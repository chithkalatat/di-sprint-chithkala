import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  Check,
  CheckCircle2,
  Clock,
  Droplets,
  MapPin,
  PauseCircle,
  Search,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { RouteError, RouteNotFound } from "@/components/dairy/RouteStates";
import { StatCard } from "@/components/dairy/StatCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";
import { formatDate, formatLitres, formatTime, istToday } from "@/lib/dairy";
import {
  activePausesQuery,
  dayDeliveriesQuery,
  householdsQuery,
  settingsQuery,
} from "@/lib/queries";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/_authenticated/staff")({
  validateSearch: (s) => {
    const q = s["q"];
    return typeof q === "string" && q ? { q } : {};
  },
  beforeLoad: ({ context }) => {
    if (!context.roles.includes("staff") && !context.roles.includes("owner")) {
      throw redirect({ to: "/dashboard" });
    }
  },
  loader: async ({ context }) => {
    const qc = context.queryClient;
    const today = istToday();
    await Promise.all([
      qc.ensureQueryData(householdsQuery),
      qc.ensureQueryData(dayDeliveriesQuery(today)),
      qc.ensureQueryData(activePausesQuery(today)),
      qc.ensureQueryData(settingsQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Today's delivery round – Gokula Fresh Dairy" },
      { name: "description", content: "Today's milk delivery list for Gokula Fresh Dairy staff." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Today's delivery round – Gokula Fresh Dairy" },
      {
        property: "og:description",
        content: "Today's milk delivery list for Gokula Fresh Dairy staff.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: StaffPage,
});
function StaffPage() {
  const today = istToday();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const queryClient = useQueryClient();
  const [query, setQuery] = useState(search.q ?? "");
  const { data: households } = useSuspenseQuery(householdsQuery);
  const { data: deliveries } = useSuspenseQuery(dayDeliveriesQuery(today));
  const { data: pauses } = useSuspenseQuery(activePausesQuery(today));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const deliveredBy = new Map(deliveries.map((d) => [d.household_id, d]));
  const pausedBy = new Map(pauses.map((p) => [p.household_id, p]));
  const route = households.filter((h) => h.active);
  const paused = route.filter((h) => pausedBy.has(h.id) && !deliveredBy.has(h.id));
  const done = route.filter((h) => deliveredBy.has(h.id));
  const pending = route.filter((h) => !deliveredBy.has(h.id) && !pausedBy.has(h.id));
  const remainingLitres = pending.reduce((sum, h) => sum + h.daily_litres, 0);
  const toDeliver = done.length + pending.length;
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? route.filter((h) => `${h.name} ${h.address}`.toLowerCase().includes(needle))
    : route;
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["deliveries"] }),
      queryClient.invalidateQueries({ queryKey: ["pauses"] }),
      queryClient.invalidateQueries({ queryKey: ["billing"] }),
    ]);
  const mark = useMutation({
    mutationFn: async (householdId) => {
      const { error } = await supabase.rpc("mark_delivered", { _household_id: householdId });
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
    onError: async (e) => {
      toast.error(e.message);
      await refresh();
    },
  });
  const undo = useMutation({
    mutationFn: async (householdId) => {
      const { error } = await supabase.rpc("undo_delivery", { _household_id: householdId });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Delivery undone");
    },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div>
        <p className="text-sm font-semibold text-primary">
          {formatDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
        <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight">
          <MapPin className="size-6 shrink-0 text-primary" aria-hidden="true" />
          {settings.route_name}
        </h1>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard
          icon={CheckCircle2}
          tone="delivered"
          label="Completed"
          value={done.length}
          hint={`of ${toDeliver} to deliver`}
        />
        <StatCard icon={Clock} tone="pending" label="Pending" value={pending.length} />
        <StatCard
          icon={PauseCircle}
          tone="paused"
          label="Paused today"
          value={paused.length}
          hint="Do not deliver"
        />
        <StatCard
          icon={Droplets}
          label="Milk remaining"
          value={formatLitres(remainingLitres)}
          hint="Still to hand out"
        />
      </div>
      <Progress
        value={toDeliver === 0 ? 0 : (done.length / toDeliver) * 100}
        aria-label="Deliveries completed"
        className="h-3"
      />

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          type="search"
          aria-label="Search households"
          placeholder="Search household or street"
          value={query}
          className="h-13 rounded-2xl bg-card pl-12 text-base"
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            void navigate({
              to: ".",
              replace: true,
              search: value.trim() ? { q: value.trim() } : {},
            });
          }}
        />
      </div>

      <ul className="grid gap-3" data-testid="route-list">
        {visible.length === 0 ? (
          <li className="rounded-2xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No household matches "{query}".
          </li>
        ) : null}
        {visible.map((h) => {
          const delivery = deliveredBy.get(h.id);
          const pause = delivery ? undefined : pausedBy.get(h.id);
          const state = delivery ? "delivered" : pause ? "paused" : "pending";
          return (
            <li
              key={h.id}
              data-state={state}
              className={cn(
                "rounded-2xl border-2 bg-card p-4 shadow-(--shadow-card)",
                state === "delivered" && "border-delivered/40",
                state === "paused" && "border-paused bg-paused-soft",
                state === "pending" && "border-transparent",
              )}
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="min-w-0">
                  <p className="truncate text-lg font-bold">{h.name}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {h.address || "No address"}
                  </p>
                </div>
                <div className="shrink-0 rounded-xl bg-secondary px-3 py-1.5 text-center text-secondary-foreground">
                  <p className="text-xl font-extrabold leading-tight">
                    {Number(h.daily_litres.toFixed(2))}
                  </p>
                  <p className="text-[11px] font-semibold uppercase tracking-wide">
                    {h.daily_litres === 1 ? "litre" : "litres"}
                  </p>
                </div>
              </div>

              {state === "paused" && pause ? (
                <>
                  <p className="mt-3 flex items-center gap-2 text-sm font-bold text-paused-strong">
                    <PauseCircle className="size-5 shrink-0" aria-hidden="true" />
                    Paused until {formatDate(pause.end_date)} — do not deliver
                  </p>
                  <Button disabled className="mt-3 h-14 w-full rounded-xl text-lg">
                    Mark as Delivered
                  </Button>
                </>
              ) : state === "delivered" && delivery ? (
                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-delivered-soft px-4 py-3 text-delivered-strong">
                  <p className="flex min-w-0 items-center gap-2 text-sm font-bold">
                    <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Delivered at {formatTime(delivery.delivered_at)}
                    </span>
                  </p>
                  <Button
                    variant="outline"
                    className="h-11 shrink-0 bg-card text-foreground"
                    disabled={undo.isPending && undo.variables === h.id}
                    onClick={() => undo.mutate(h.id)}
                  >
                    <Undo2 />
                    Undo
                  </Button>
                </div>
              ) : (
                <Button
                  className="mt-3 h-14 w-full rounded-xl text-lg"
                  disabled={mark.isPending && mark.variables === h.id}
                  onClick={() => mark.mutate(h.id)}
                >
                  <Check className="size-6!" />
                  {mark.isPending && mark.variables === h.id ? "Saving…" : "Mark as Delivered"}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
