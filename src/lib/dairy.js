// Pure date, money and billing helpers. Dates are IST calendar days as "YYYY-MM-DD" strings.
export const IST = "Asia/Kolkata";
export function istToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
function toUTC(date) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
}
export function isMonth(value) {
  return typeof value === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}
export function monthOf(date) {
  return date.slice(0, 7);
}
export function addDays(date, days) {
  const d = toUTC(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function shiftMonth(month, by) {
  const d = toUTC(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + by);
  return d.toISOString().slice(0, 7);
}
export function monthDays(month) {
  const days = [];
  const end = `${shiftMonth(month, 1)}-01`;
  for (let d = `${month}-01`; d < end; d = addDays(d, 1)) days.push(d);
  return days;
}
/** 0 = Sunday */
export function weekday(date) {
  return toUTC(date).getUTCDay();
}
export function formatDate(date, options = { day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone: "UTC" }).format(toUTC(date));
}
export function formatMonth(month) {
  return formatDate(`${month}-01`, { month: "long", year: "numeric" });
}
export function formatTime(iso) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));
}
export function formatINR(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
export function formatLitres(litres) {
  return `${Number(litres.toFixed(2))} L`;
}
export function pauseOn(pauses, date) {
  return pauses.find((p) => !p.cancelled_at && p.start_date <= date && date <= p.end_date);
}
/**
 * What one calendar day means for a household. A confirmed delivery wins; a paused day is
 * never pending; delivery resumes by itself the day after a pause ends.
 */
export function dayStatus(date, ctx) {
  if (ctx.delivered.has(date)) return "delivered";
  if (ctx.startDate && date < ctx.startDate) return "none";
  if (pauseOn(ctx.pauses, date)) return "paused";
  if (date === ctx.today) return "pending";
  return date < ctx.today ? "missed" : "upcoming";
}
const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
/** A bill is the sum of confirmed deliveries only: litres actually delivered x that day's price. */
export function computeBill(deliveries) {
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
export function pausedDaysInMonth(pauses, month) {
  return monthDays(month).filter((d) => pauseOn(pauses, d)).length;
}
function csvCell(value) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}
export function billsToCsv(rows, month) {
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
