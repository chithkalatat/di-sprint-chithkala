import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { CheckCircle2, Clock, Droplets, IndianRupee, PauseCircle } from "lucide-react";
import { BillBreakdown } from "@/components/dairy/BillBreakdown";
import { DeliveryCalendar } from "@/components/dairy/DeliveryCalendar";
import { PauseManager } from "@/components/dairy/PauseManager";
import { RouteError, RouteNotFound } from "@/components/dairy/RouteStates";
import { StatCard } from "@/components/dairy/StatCard";
import {
  computeBill,
  dayStatus,
  formatDate,
  formatINR,
  formatLitres,
  formatMonth,
  formatTime,
  isMonth,
  istToday,
  monthOf,
  pauseOn,
  pausedDaysInMonth,
} from "@/lib/dairy";
import {
  householdDeliveriesQuery,
  householdPausesQuery,
  householdsQuery,
  settingsQuery,
} from "@/lib/queries";
export const Route = createFileRoute("/_authenticated/household")({
  validateSearch: (s) => {
    const month = s["month"];
    return isMonth(month) ? { month } : {};
  },
  loaderDeps: ({ search }) => ({ month: search.month }),
  beforeLoad: ({ context }) => {
    if (!context.roles.includes("household")) throw redirect({ to: "/dashboard" });
  },
  loader: async ({ context, deps }) => {
    const qc = context.queryClient;
    const thisMonth = monthOf(istToday());
    const [households] = await Promise.all([
      qc.ensureQueryData(householdsQuery),
      qc.ensureQueryData(settingsQuery),
    ]);
    const mine = households.find((h) => h.user_id === context.user.id);
    if (!mine) return;
    await Promise.all([
      qc.ensureQueryData(householdDeliveriesQuery(mine.id, thisMonth)),
      qc.ensureQueryData(householdDeliveriesQuery(mine.id, deps.month ?? thisMonth)),
      qc.ensureQueryData(householdPausesQuery(mine.id)),
    ]);
  },
  head: () => ({
    meta: [
      { title: "My milk – Gokula Fresh Dairy" },
      { name: "description", content: "Your daily milk deliveries, pauses and monthly bill." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "My milk – Gokula Fresh Dairy" },
      {
        property: "og:description",
        content: "Your daily milk deliveries, pauses and monthly bill.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: HouseholdPage,
});
function HouseholdPage() {
  const { user } = Route.useRouteContext();
  const { data: households } = useSuspenseQuery(householdsQuery);
  const mine = households.find((h) => h.user_id === user.id);
  if (!mine) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border bg-card p-8 text-center shadow-(--shadow-card)">
        <h1 className="text-xl font-bold">No subscription linked yet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please ask Gokula Fresh Dairy to link your account to your household.
        </p>
      </div>
    );
  }
  return <HouseholdDashboard household={mine} />;
}
function HouseholdDashboard({ household }) {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = istToday();
  const thisMonth = monthOf(today);
  const month = search.month ?? thisMonth;
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const { data: currentDeliveries } = useSuspenseQuery(
    householdDeliveriesQuery(household.id, thisMonth),
  );
  const { data: monthDeliveries } = useSuspenseQuery(householdDeliveriesQuery(household.id, month));
  const { data: pauses } = useSuspenseQuery(householdPausesQuery(household.id));
  const currentBill = computeBill(currentDeliveries);
  const viewedBill = computeBill(monthDeliveries);
  const todayDelivery = currentDeliveries.find((d) => d.delivery_date === today);
  const todayPause = pauseOn(pauses, today);
  const todayStatus = dayStatus(today, {
    today,
    delivered: new Set(currentDeliveries.map((d) => d.delivery_date)),
    pauses,
  });
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {household.name} household
        </h1>
        <p className="mt-1 text-muted-foreground">
          <span className="font-semibold text-foreground">
            {formatLitres(household.daily_litres)}
          </span>{" "}
          every morning · {formatINR(settings.price_per_litre)} per litre
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {todayStatus === "delivered" ? (
          <StatCard
            icon={CheckCircle2}
            tone="delivered"
            label="Today's delivery"
            value="Delivered"
            hint={
              todayDelivery
                ? `${formatLitres(todayDelivery.litres)} at ${formatTime(todayDelivery.delivered_at)}`
                : undefined
            }
          />
        ) : todayStatus === "paused" ? (
          <StatCard
            icon={PauseCircle}
            tone="paused"
            label="Today's delivery"
            value="Paused"
            hint={todayPause ? `Until ${formatDate(todayPause.end_date)} · not charged` : undefined}
          />
        ) : (
          <StatCard
            icon={Clock}
            tone="pending"
            label="Today's delivery"
            value="Pending"
            hint={household.active ? "Not marked as delivered yet" : "Subscription is not active"}
          />
        )}
        <StatCard
          icon={IndianRupee}
          label={`Bill for ${formatMonth(thisMonth)}`}
          value={formatINR(currentBill.amount)}
          hint={`${currentBill.days} confirmed ${currentBill.days === 1 ? "delivery" : "deliveries"} so far`}
        />
        <StatCard
          icon={Droplets}
          label="Litres delivered this month"
          value={formatLitres(currentBill.litres)}
          hint="Only delivered milk is counted"
        />
      </div>

      <section
        className="rounded-2xl border bg-card p-4 shadow-(--shadow-card) sm:p-6"
        aria-labelledby="pause-title"
      >
        <h2 id="pause-title" className="text-lg font-bold">
          Going away? Pause deliveries
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Choose the first and last day without milk.
        </p>
        <PauseManager householdId={household.id} pauses={pauses} today={today} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          className="rounded-2xl border bg-card p-4 shadow-(--shadow-card) sm:p-6"
          aria-label="Delivery history"
        >
          <DeliveryCalendar
            month={month}
            today={today}
            delivered={new Set(monthDeliveries.map((d) => d.delivery_date))}
            pauses={pauses}
            startDate={istToday(new Date(household.created_at))}
            maxMonth={thisMonth}
            onMonthChange={(next) =>
              void navigate({
                to: ".",
                search: next === thisMonth ? {} : { month: next },
                resetScroll: false,
              })
            }
          />
        </section>
        <section
          className="rounded-2xl border bg-card p-4 shadow-(--shadow-card) sm:p-6"
          aria-label="Monthly bill"
        >
          <BillBreakdown
            month={month}
            bill={viewedBill}
            pausedDays={pausedDaysInMonth(pauses, month)}
            price={settings.price_per_litre}
          />
        </section>
      </div>
    </div>
  );
}
