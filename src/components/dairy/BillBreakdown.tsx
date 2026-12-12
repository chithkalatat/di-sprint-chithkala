import { computeBill, formatDate, formatINR, formatLitres, formatMonth } from "@/lib/dairy";

export function BillBreakdown({
  month,
  bill,
  pausedDays,
  price,
}: {
  month: string;
  bill: ReturnType<typeof computeBill>;
  pausedDays: number;
  price: number;
}) {
  return (
    <div data-testid="bill-breakdown">
      <h3 className="text-base font-bold">Bill for {formatMonth(month)}</h3>
      <dl className="mt-3 divide-y text-sm">
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">Confirmed deliveries</dt>
          <dd className="font-semibold">
            {bill.days} {bill.days === 1 ? "day" : "days"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">Litres delivered</dt>
          <dd className="font-semibold">{formatLitres(bill.litres)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">Price per litre</dt>
          <dd className="font-semibold">{formatINR(price)}</dd>
        </div>
        <div className="flex justify-between gap-4 py-2">
          <dt className="text-muted-foreground">Paused days (not charged)</dt>
          <dd className="font-semibold">{pausedDays}</dd>
        </div>
        <div className="flex justify-between gap-4 py-3 text-base">
          <dt className="font-bold">Total so far</dt>
          <dd className="font-extrabold text-primary">{formatINR(bill.amount)}</dd>
        </div>
      </dl>
      {bill.lines.length > 0 ? (
        <details className="mt-2 rounded-xl bg-muted px-4 py-3 text-sm">
          <summary className="cursor-pointer font-semibold">Show day-by-day charges</summary>
          <table className="mt-3 w-full text-left">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 font-medium">Date</th>
                <th className="py-1 font-medium">Litres</th>
                <th className="py-1 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.lines.map((line) => (
                <tr key={line.date} className="border-t border-border/60">
                  <td className="py-1.5">{formatDate(line.date, { day: "numeric", month: "short", weekday: "short" })}</td>
                  <td className="py-1.5">{formatLitres(line.litres)}</td>
                  <td className="py-1.5 text-right">{formatINR(line.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">No deliveries confirmed in this month.</p>
      )}
    </div>
  );
}
