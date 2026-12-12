import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { shiftMonth } from "@/lib/dairy";

export type BillingRow = Database["public"]["Functions"]["monthly_billing"]["Returns"][number];
export type Household = Pick<
  Database["public"]["Tables"]["households"]["Row"],
  "id" | "name" | "address" | "daily_litres" | "route_order" | "active" | "user_id" | "created_at"
>;

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  staleTime: 5 * 60_000,
  queryFn: async () => {
    const { data, error } = await supabase
      .from("app_settings")
      .select("price_per_litre, route_name")
      .single();
    if (error) throw error;
    return data;
  },
});

export const householdsQuery = queryOptions({
  queryKey: ["households"],
  queryFn: async (): Promise<Household[]> => {
    const { data, error } = await supabase
      .from("households")
      .select("id, name, address, daily_litres, route_order, active, user_id, created_at")
      .order("route_order")
      .order("name");
    if (error) throw error;
    return data;
  },
});

/** Confirmed deliveries of every household for one day. */
export const dayDeliveriesQuery = (date: string) =>
  queryOptions({
    queryKey: ["deliveries", "day", date],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deliveries")
        .select("household_id, litres, delivered_at")
        .eq("delivery_date", date)
        .eq("status", "delivered");
      if (error) throw error;
      return data;
    },
  });

/** Pauses that cover the given day. */
export const activePausesQuery = (date: string) =>
  queryOptions({
    queryKey: ["pauses", "active", date],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pauses")
        .select("id, household_id, start_date, end_date")
        .is("cancelled_at", null)
        .lte("start_date", date)
        .gte("end_date", date);
      if (error) throw error;
      return data;
    },
  });

export const householdPausesQuery = (householdId: string) =>
  queryOptions({
    queryKey: ["pauses", "household", householdId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pauses")
        .select("id, household_id, start_date, end_date, cancelled_at")
        .eq("household_id", householdId)
        .is("cancelled_at", null)
        .order("start_date");
      if (error) throw error;
      return data;
    },
  });

/** Confirmed deliveries of one household in one month ("YYYY-MM"). */
export const householdDeliveriesQuery = (householdId: string, month: string) =>
  queryOptions({
    queryKey: ["deliveries", "household", householdId, month],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("deliveries")
        .select("delivery_date, litres, price_per_litre, delivered_at")
        .eq("household_id", householdId)
        .eq("status", "delivered")
        .gte("delivery_date", `${month}-01`)
        .lt("delivery_date", `${shiftMonth(month, 1)}-01`)
        .order("delivery_date");
      if (error) throw error;
      return data;
    },
  });

export const billingQuery = (month: string) =>
  queryOptions({
    queryKey: ["billing", month],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("monthly_billing", { _month: `${month}-01` });
      if (error) throw error;
      return data;
    },
  });
