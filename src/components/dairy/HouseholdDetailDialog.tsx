import { useQuery } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";

import { BillBreakdown } from "@/components/dairy/BillBreakdown";
import { DeliveryCalendar } from "@/components/dairy/DeliveryCalendar";
import { PauseManager } from "@/components/dairy/PauseManager";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { computeBill, formatLitres, istToday, pausedDaysInMonth } from "@/lib/dairy";
import { householdDeliveriesQuery, householdPausesQuery, type Household } from "@/lib/queries";

export function HouseholdDetailDialog({
  household,
  month,
  today,
  price,
  onInvite,
  onClose,
}: {
  household: Household;
  month: string;
  today: string;
  price: number;
  onInvite: () => void;
  onClose: () => void;
}) {
  const deliveries = useQuery(householdDeliveriesQuery(household.id, month));
  const pauses = useQuery(householdPausesQuery(household.id));
  const ready = deliveries.data && pauses.data;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{household.name} household</DialogTitle>
          <DialogDescription>
            {formatLitres(household.daily_litres)} every morning
            {household.address ? ` · ${household.address}` : ""}
          </DialogDescription>
        </DialogHeader>
        {!ready ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {deliveries.isError || pauses.isError ? "Details could not be loaded." : "Loading…"}
          </p>
        ) : (
          <div className="grid gap-6">
            <BillBreakdown
              month={month}
              bill={computeBill(deliveries.data)}
              pausedDays={pausedDaysInMonth(pauses.data, month)}
              price={price}
            />
            <DeliveryCalendar
              month={month}
              today={today}
              delivered={new Set(deliveries.data.map((d) => d.delivery_date))}
              pauses={pauses.data}
              startDate={istToday(new Date(household.created_at))}
            />
            <div>
              <h3 className="mb-3 text-base font-bold">Pause deliveries</h3>
              <PauseManager householdId={household.id} pauses={pauses.data} today={today} />
            </div>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-muted px-4 py-3">
              <p className="min-w-0 text-sm">
                {household.user_id
                  ? "This household has an account and can see its own deliveries and bills."
                  : "This household has no account yet."}
              </p>
              {household.user_id ? null : (
                <Button variant="outline" size="sm" className="shrink-0 bg-card" onClick={onInvite}>
                  <UserPlus />
                  Invite
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
