import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Droplets,
  Eye,
  IndianRupee,
  PauseCircle,
  Pencil,
  Plus,
  Search,
  Truck,
  UserCheck,
  Users,
} from "lucide-react";
import { useState } from "react";
import { AccountsCard } from "@/components/dairy/AccountsCard";
import { selectClass } from "@/components/dairy/fields";
import { HouseholdDetailDialog } from "@/components/dairy/HouseholdDetailDialog";
import { HouseholdFormDialog } from "@/components/dairy/HouseholdFormDialog";
import { InviteDialog } from "@/components/dairy/InviteDialog";
import { RouteError, RouteNotFound } from "@/components/dairy/RouteStates";
import { StatCard } from "@/components/dairy/StatCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  billsToCsv,
  formatINR,
  formatLitres,
  formatMonth,
  isMonth,
  istToday,
  monthOf,
  shiftMonth,
} from "@/lib/dairy";
import {
  activePausesQuery,
  billingQuery,
  dayDeliveriesQuery,
  householdsQuery,
  settingsQuery,
} from "@/lib/queries";
function buildSearch(month, thisMonth, q, show) {
  const out = {};
  if (month !== thisMonth) out.month = month;
  if (q.trim()) out.q = q.trim();
  if (show !== "all") out.show = show;
  return out;
}
export const Route = createFileRoute("/_authenticated/owner")({
  validateSearch: (s) => {
    const out = {};
    const month = s["month"];
    const q = s["q"];
    const show = s["show"];
    if (isMonth(month)) out.month = month;
    if (typeof q === "string" && q) out.q = q;
    if (show === "active" || show === "paused" || show === "inactive") out.show = show;
    return out;
  },
  loaderDeps: ({ search }) => ({ month: search.month }),
  beforeLoad: ({ context }) => {
    if (!context.roles.includes("owner")) throw redirect({ to: "/dashboard" });
  },
  loader: async ({ context, deps }) => {
    const qc = context.queryClient;
    const today = istToday();
    await Promise.all([
      qc.ensureQueryData(householdsQuery),
      qc.ensureQueryData(billingQuery(deps.month ?? monthOf(today))),
      qc.ensureQueryData(dayDeliveriesQuery(today)),
      qc.ensureQueryData(activePausesQuery(today)),
      qc.ensureQueryData(settingsQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "Owner overview – Gokula Fresh Dairy" },
      {
        name: "description",
        content: "Deliveries, subscriptions and monthly bills for the dairy.",
      },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Owner overview – Gokula Fresh Dairy" },
      {
        property: "og:description",
        content: "Deliveries, subscriptions and monthly bills for the dairy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: OwnerPage,
});
function OwnerPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const today = istToday();
  const thisMonth = monthOf(today);
  const month = search.month ?? thisMonth;
  const show = search.show ?? "all";
  const [query, setQuery] = useState(search.q ?? "");
  const [dialog, setDialog] = useState(null);
  const { data: households } = useSuspenseQuery(householdsQuery);
  const { data: billing } = useSuspenseQuery(billingQuery(month));
  const { data: deliveries } = useSuspenseQuery(dayDeliveriesQuery(today));
  const { data: pauses } = useSuspenseQuery(activePausesQuery(today));
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const deliveredToday = new Set(deliveries.map((d) => d.household_id));
  const pausedToday = new Set(
    pauses.map((p) => p.household_id).filter((id) => !deliveredToday.has(id)),
  );
  const active = households.filter((h) => h.active);
  const pausedCount = active.filter((h) => pausedToday.has(h.id)).length;
  const doneCount = active.filter((h) => deliveredToday.has(h.id)).length;
  const pendingCount = active.length - pausedCount - doneCount;
  const totalLitres = billing.reduce((sum, r) => sum + r.delivered_litres, 0);
  const totalAmount = billing.reduce((sum, r) => sum + r.amount, 0);
  const needle = query.trim().toLowerCase();
  const rows = billing.filter((r) => {
    if (needle && !r.household_name.toLowerCase().includes(needle)) return false;
    if (show === "inactive") return !r.active;
    if (show === "paused") return r.active && pausedToday.has(r.household_id);
    if (show === "active") return r.active && !pausedToday.has(r.household_id);
    return true;
  });
  const shownLitres = rows.reduce((sum, r) => sum + r.delivered_litres, 0);
  const shownAmount = rows.reduce((sum, r) => sum + r.amount, 0);
  const go = (nextMonth, nextQuery, nextShow) =>
    void navigate({
      to: ".",
      replace: true,
      resetScroll: false,
      search: buildSearch(nextMonth, thisMonth, nextQuery, nextShow),
    });
  function exportCsv() {
    const blob = new Blob([`\ufeff${billsToCsv(billing, month)}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gokula-fresh-dairy-bills-${month}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const selected =
    dialog && (dialog.kind === "edit" || dialog.kind === "view")
      ? households.find((h) => h.id === dialog.id)
      : undefined;
  const nextOrder = households.reduce((max, h) => Math.max(max, h.route_order), 0) + 1;
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Owner overview</h1>
        <p className="mt-1 text-muted-foreground">
          {settings.route_name} · {formatINR(settings.price_per_litre)} per litre
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard
          icon={Users}
          label="Total households"
          value={active.length}
          hint={
            households.length > active.length
              ? `plus ${households.length - active.length} inactive`
              : "with a subscription"
          }
        />
        <StatCard
          icon={Droplets}
          label="Litres delivered"
          value={formatLitres(totalLitres)}
          hint={formatMonth(month)}
        />
        <StatCard
          icon={IndianRupee}
          label="Billed amount"
          value={formatINR(totalAmount)}
          hint={`${formatMonth(month)} · confirmed deliveries only`}
        />
        <StatCard
          icon={Truck}
          tone={pendingCount === 0 ? "delivered" : "pending"}
          label="Today's deliveries"
          value={`${doneCount} done`}
          hint={`${pendingCount} pending`}
        />
        <StatCard
          icon={UserCheck}
          tone="delivered"
          label="Active subscriptions"
          value={active.length - pausedCount}
          hint="Receiving milk today"
        />
        <StatCard
          icon={PauseCircle}
          tone="paused"
          label="Paused subscriptions"
          value={pausedCount}
          hint="Paused today · not charged"
        />
      </div>

      <section
        className="rounded-2xl border bg-card p-4 shadow-(--shadow-card) sm:p-6"
        aria-labelledby="billing-title"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="billing-title" className="text-lg font-bold">
            Monthly bills
          </h2>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              onClick={() => go(shiftMonth(month, -1), query, show)}
            >
              <ChevronLeft />
            </Button>
            <span className="min-w-36 text-center text-sm font-bold" data-testid="billing-month">
              {formatMonth(month)}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              disabled={month >= thisMonth}
              onClick={() => go(shiftMonth(month, 1), query, show)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto_auto]">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Search households"
              placeholder="Search household"
              className="h-11 pl-9"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                go(month, e.target.value, show);
              }}
            />
          </div>
          <select
            aria-label="Filter households"
            className={selectClass}
            value={show}
            onChange={(e) => go(month, query, e.target.value)}
          >
            <option value="all">All households</option>
            <option value="active">Active today</option>
            <option value="paused">Paused today</option>
            <option value="inactive">Inactive</option>
          </select>
          <Button variant="outline" className="h-11" onClick={exportCsv}>
            <Download />
            Export CSV
          </Button>
          <Button className="h-11" onClick={() => setDialog({ kind: "add" })}>
            <Plus />
            Add household
          </Button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Household</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Daily</TableHead>
                <TableHead className="hidden text-right md:table-cell">Days delivered</TableHead>
                <TableHead className="hidden text-right md:table-cell">Paused days</TableHead>
                <TableHead className="text-right">Litres</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                    No households match.
                  </TableCell>
                </TableRow>
              ) : null}
              {rows.map((r) => (
                <TableRow key={r.household_id} data-testid="bill-row">
                  <TableCell>
                    <p className="font-semibold">{r.household_name}</p>
                    {!r.active ? (
                      <Badge variant="secondary">Inactive</Badge>
                    ) : pausedToday.has(r.household_id) ? (
                      <Badge className="bg-paused-soft text-paused-strong hover:bg-paused-soft">
                        Paused today
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell className="hidden text-right sm:table-cell">
                    {formatLitres(r.daily_litres)}
                  </TableCell>
                  <TableCell className="hidden text-right md:table-cell">
                    {r.delivered_days}
                  </TableCell>
                  <TableCell className="hidden text-right md:table-cell">{r.paused_days}</TableCell>
                  <TableCell className="text-right">{formatLitres(r.delivered_litres)}</TableCell>
                  <TableCell className="text-right font-bold">{formatINR(r.amount)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`View ${r.household_name} bill`}
                        onClick={() => setDialog({ kind: "view", id: r.household_id })}
                      >
                        <Eye />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${r.household_name}`}
                        onClick={() => setDialog({ kind: "edit", id: r.household_id })}
                      >
                        <Pencil />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="font-bold">Total ({rows.length})</TableCell>
                <TableCell className="hidden sm:table-cell" />
                <TableCell className="hidden md:table-cell" />
                <TableCell className="hidden md:table-cell" />
                <TableCell className="text-right font-bold">{formatLitres(shownLitres)}</TableCell>
                <TableCell className="text-right font-bold">{formatINR(shownAmount)}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </section>

      <AccountsCard onInvite={() => setDialog({ kind: "invite" })} />

      {dialog?.kind === "add" ? (
        <HouseholdFormDialog
          key="new"
          household={null}
          nextOrder={nextOrder}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === "edit" && selected ? (
        <HouseholdFormDialog
          key={selected.id}
          household={selected}
          nextOrder={nextOrder}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === "view" && selected ? (
        <HouseholdDetailDialog
          household={selected}
          month={month}
          today={today}
          price={settings.price_per_litre}
          onInvite={() => setDialog({ kind: "invite", householdId: selected.id })}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog?.kind === "invite" ? (
        dialog.householdId ? (
          <InviteDialog
            key={dialog.householdId}
            households={households}
            presetHouseholdId={dialog.householdId}
            onClose={() => setDialog(null)}
          />
        ) : (
          <InviteDialog key="invite" households={households} onClose={() => setDialog(null)} />
        )
      ) : null}
    </div>
  );
}
