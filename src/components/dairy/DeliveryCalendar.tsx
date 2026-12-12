import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  dayStatus,
  formatDate,
  formatMonth,
  monthDays,
  shiftMonth,
  weekday,
  type DayStatus,
  type PauseRange,
} from "@/lib/dairy";
import { cn } from "@/lib/utils";

const STYLES: Record<DayStatus, string> = {
  delivered: "bg-delivered text-on-status font-bold",
  pending: "bg-pending text-foreground font-bold",
  paused: "bg-paused text-on-status font-bold",
  missed: "bg-muted text-muted-foreground",
  upcoming: "border border-border bg-card text-foreground",
  none: "text-muted-foreground/50",
};

const LABELS: Record<DayStatus, string> = {
  delivered: "Delivered",
  pending: "Pending",
  paused: "Paused",
  missed: "Not delivered",
  upcoming: "Upcoming",
  none: "Before subscription",
};

const LEGEND: DayStatus[] = ["delivered", "pending", "paused", "missed"];

export function DeliveryCalendar({
  month,
  today,
  delivered,
  pauses,
  startDate,
  onMonthChange,
  maxMonth,
}: {
  month: string;
  today: string;
  delivered: ReadonlySet<string>;
  pauses: readonly PauseRange[];
  startDate?: string;
  onMonthChange?: (month: string) => void;
  maxMonth?: string;
}) {
  const days = monthDays(month);
  const first = days[0];
  const blanks = first ? weekday(first) : 0;
  const ctx = startDate ? { today, delivered, pauses, startDate } : { today, delivered, pauses };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-base font-bold">{formatMonth(month)}</h3>
        {onMonthChange ? (
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous month"
              onClick={() => onMonthChange(shiftMonth(month, -1))}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next month"
              disabled={maxMonth !== undefined && month >= maxMonth}
              onClick={() => onMonthChange(shiftMonth(month, 1))}
            >
              <ChevronRight />
            </Button>
          </div>
        ) : null}
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center" data-testid="delivery-calendar">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="pb-1 text-xs font-semibold text-muted-foreground">
            {d}
          </div>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const status = dayStatus(date, ctx);
          return (
            <div
              key={date}
              data-status={status}
              data-date={date}
              aria-label={`${formatDate(date)}: ${LABELS[status]}`}
              className={cn(
                "flex aspect-square items-center justify-center rounded-xl text-sm",
                STYLES[status],
                date === today && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
              )}
            >
              {Number(date.slice(8))}
            </div>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {LEGEND.map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span className={cn("size-3.5 rounded-sm", STYLES[status])} aria-hidden="true" />
            {LABELS[status]}
          </li>
        ))}
      </ul>
    </div>
  );
}
