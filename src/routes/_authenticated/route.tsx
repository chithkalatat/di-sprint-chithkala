import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

import { Logo } from "@/components/dairy/Logo";
import { PagePending } from "@/components/dairy/RouteStates";
import { Button } from "@/components/ui/button";
import { useLiveUpdates } from "@/hooks/use-live-updates";
import { supabase } from "@/integrations/supabase/client";

// The session lives in the browser, so this subtree renders on the client only.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: rows, error } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id);
    if (error) throw error;
    return {
      user: { id: data.user.id, email: data.user.email ?? "" },
      roles: rows.map((r) => r.role),
    };
  },
  pendingComponent: PagePending,
  component: AuthenticatedLayout,
});

const navLink =
  "rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-accent";
const navActive = { className: "bg-primary text-primary-foreground hover:bg-primary" };

function AuthenticatedLayout() {
  const { user, roles } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  useLiveUpdates();

  const roleLabel = roles.includes("owner")
    ? "Owner"
    : roles.includes("staff")
      ? "Delivery staff"
      : roles.includes("household")
        ? "Household"
        : "No access yet";

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-3">
            <Logo className="size-10 shrink-0" />
            <div className="min-w-0">
              <p className="truncate font-bold leading-tight">Gokula Fresh Dairy</p>
              <p className="truncate text-xs text-muted-foreground">
                {roleLabel} · {user.email}
              </p>
            </div>
          </Link>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0"
            onClick={() => void signOut()}
            aria-label="Sign out"
          >
            <LogOut />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
        {roles.includes("owner") ? (
          <nav className="mx-auto flex max-w-6xl gap-2 px-4 pb-3" aria-label="Sections">
            <Link to="/owner" className={navLink} activeProps={navActive}>
              Overview
            </Link>
            <Link to="/staff" className={navLink} activeProps={navActive}>
              Delivery round
            </Link>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
