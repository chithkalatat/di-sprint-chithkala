import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

type Result = { ok: true } | { ok: false; error: string };

async function assertOwner(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "owner" });
  if (error || !data) throw new Error("Only the owner can manage accounts");
}

const inviteSchema = z.object({
  role: z.enum(["owner", "staff", "household"]),
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  // Household only: link an existing household, or create one with this daily quantity.
  householdId: z.string().uuid().optional(),
  dailyLitres: z.number().positive().max(50).optional(),
  redirectTo: z.string().url().max(300),
});

/** The owner invites a household, a staff member or another owner; they set their own password. */
export const inviteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => inviteSchema.parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    await assertOwner(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if (data.role === "household") {
      if (data.householdId) {
        const { data: household } = await supabaseAdmin
          .from("households")
          .select("user_id")
          .eq("id", data.householdId)
          .maybeSingle();
        if (!household) return { ok: false, error: "That household no longer exists." };
        if (household.user_id) return { ok: false, error: "That household already has an account." };
      } else if (data.dailyLitres === undefined) {
        return { ok: false, error: "Enter the daily milk quantity for this household." };
      }
    }

    const { data: invited, error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(
      data.email,
      { redirectTo: data.redirectTo, data: { full_name: data.name } },
    );
    if (inviteError || !invited.user) {
      const message = inviteError?.message.toLowerCase() ?? "";
      console.error("inviteAccount failed", inviteError?.message);
      if (message.includes("already")) {
        return { ok: false, error: "An account with this email already exists." };
      }
      if (message.includes("rate limit")) {
        return {
          ok: false,
          error: "Too many invitation emails were sent just now. Please try again in an hour.",
        };
      }
      return { ok: false, error: "The invitation could not be sent. Check the email address." };
    }

    const userId = invited.user.id;
    let failed = false;
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: userId, role: data.role });
    failed = Boolean(roleError);

    if (!failed && data.role === "household") {
      if (data.householdId) {
        const { error } = await supabaseAdmin
          .from("households")
          .update({ user_id: userId })
          .eq("id", data.householdId);
        failed = Boolean(error);
      } else {
        const { data: last } = await supabaseAdmin
          .from("households")
          .select("route_order")
          .order("route_order", { ascending: false })
          .limit(1)
          .maybeSingle();
        const { error } = await supabaseAdmin.from("households").insert({
          name: data.name,
          daily_litres: data.dailyLitres ?? 1,
          route_order: (last?.route_order ?? 0) + 1,
          user_id: userId,
        });
        failed = Boolean(error);
      }
    }

    if (failed) {
      console.error("inviteAccount setup failed", roleError?.message);
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return { ok: false, error: "The account could not be set up. Please try again." };
    }
    return { ok: true };
  });

export type Account = {
  id: string;
  email: string;
  name: string;
  role: "owner" | "staff" | "household";
  household: string | null;
  status: "active" | "invited";
  isYou: boolean;
};

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Account[]> => {
    await assertOwner(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [roles, households, users] = await Promise.all([
      supabaseAdmin.from("user_roles").select("user_id, role"),
      supabaseAdmin.from("households").select("name, user_id").not("user_id", "is", null),
      supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    ]);
    if (roles.error || households.error || users.error) {
      console.error("listAccounts failed", roles.error ?? households.error ?? users.error);
      throw new Error("Accounts could not be loaded");
    }
    const byId = new Map(users.data.users.map((u) => [u.id, u]));
    const order = { owner: 0, staff: 1, household: 2 } as const;
    return roles.data
      .flatMap((r): Account[] => {
        const user = byId.get(r.user_id);
        if (!user) return [];
        const fullName: unknown = user.user_metadata["full_name"];
        const household = households.data.find((h) => h.user_id === r.user_id)?.name ?? null;
        return [
          {
            id: user.id,
            email: user.email ?? "",
            name: typeof fullName === "string" ? fullName : (household ?? ""),
            role: r.role,
            household,
            status: user.email_confirmed_at ? "active" : "invited",
            isYou: user.id === context.userId,
          },
        ];
      })
      .sort((a, b) => order[a.role] - order[b.role] || a.email.localeCompare(b.email));
  });

/** Removes a person's access. Their household, deliveries and bills stay. */
export const removeAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    await assertOwner(context.supabase, context.userId);
    if (data.userId === context.userId) {
      return { ok: false, error: "You cannot remove your own account." };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: unlinkError } = await supabaseAdmin
      .from("households")
      .update({ user_id: null })
      .eq("user_id", data.userId);
    const { error } = unlinkError
      ? { error: unlinkError }
      : await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) {
      console.error("removeAccount failed", error.message);
      return { ok: false, error: "The account could not be removed. Please try again." };
    }
    return { ok: true };
  });
