// Pure date, money and billing helpers. Dates are IST calendar days as "YYYY-MM-DD" strings.

export const IST = "Asia/Kolkata";

export function istToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function toUTC(date: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
}

export function isMonth(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function addDays(date: string, days: number): string {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function shiftMonth(month: string, by: number): string {
  const d = toUTC(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}

export function monthDays(month: string): string[] {
  const days: string[] = [];
  const end = `${shiftMonth(month, 1)}-01`;
  for (let d = `${month}-01`; d < end; d = addDays(d, 1)) days.push(d);
  return days;
}

/** 0 = Sunday */
export function weekday(date: string): number {
  return toUTC(date).getUTCDay();
}

export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" },
): string {
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(toUTC(date));
}

export function formatMonth(month: string): string {
  return formatDate(`${month}-01`, { month: "long", year: "numeric" });
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatLitres(litres: number): string {
  return `${Number(litres.toFixed(2))} L`;
}

export type PauseRange = { start_date: string; end_date: string; cancelled_at?: string | null };
export type DeliveryCharge = { delivery_date: string; litres: number; price_per_litre: number };
export type DayStatus = "delivered" | "paused" | "pending" | "missed" | "upcoming" | "none";

export function pauseOn<T extends PauseRange>(pauses: readonly T[], date: string): T | undefined {
  return pauses.find((p) => !p.cancelled_at && p.start_date <= date && date <= p.end_date);
}

/**
 * What one calendar day means for a household. A confirmed delivery wins; a paused day is
 * never pending; delivery resumes by itself the day after a pause ends.
 */
export function dayStatus(
  date: string,
  ctx: {
    today: string;
    delivered: ReadonlySet<string>;
    pauses: readonly PauseRange[];
    startDate?: string;
  },
): DayStatus {
  if (ctx.delivered.has(date)) return "delivered";
  if (ctx.startDate && date < ctx.startDate) return "none";
  if (pauseOn(ctx.pauses, date)) return "paused";
  if (date === ctx.today) return "pending";
  return date < ctx.today ? "missed" : "upcoming";
}

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** A bill is the sum of confirmed deliveries only: litres actually delivered x that day's price. */
export function computeBill(deliveries: readonly DeliveryCharge[]) {
  const lines = deliveries.map((d) => ({
    date: d.delivery_date,
    litres: d.litres,
    rate: d.price_per_litre,
    amount: round2(d.litres * d.price_per_litre),
  }));
  return {
    days: lines.length,
    litres: round2(lines.reduce((sum, l) => sum + l.litres, 0)),
    amount: round2(lines.reduce((sum, l) => sum + l.amount, 0)),
    lines,
  };
}

export function pausedDaysInMonth(pauses: readonly PauseRange[], month: string): number {
  return monthDays(month).filter((d) => pauseOn(pauses, d)).length;
}

export type BillRow = {
  household_name: string;
  daily_litres: number;
  delivered_days: number;
  paused_days: number;
  delivered_litres: number;
  amount: number;
};

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function billsToCsv(rows: readonly BillRow[], month: string): string {
  const header = [
    "Household",
    "Daily litres",
    "Days delivered",
    "Paused days (not charged)",
    "Litres delivered",
    "Amount (INR)",
  ];
  const body = rows.map((r) => [
    r.household_name,
    r.daily_litres,
    r.delivered_days,
    r.paused_days,
    r.delivered_litres,
    r.amount.toFixed(2),
  ]);
  const total = [
    `Total for ${formatMonth(month)}`,
    "",
    "",
    "",
    round2(rows.reduce((s, r) => s + r.delivered_litres, 0)),
    rows.reduce((s, r) => s + r.amount, 0).toFixed(2),
  ];
  return [header, ...body, total].map((line) => line.map(csvCell).join(",")).join("\r\n");
}
