import { describe, expect, it } from "vitest";

import {
  billsToCsv,
  computeBill,
  dayStatus,
  formatINR,
  istToday,
  pausedDaysInMonth,
} from "@/lib/dairy";

const PRICE = 56;
const delivery = (date: string, litres: number) => ({
  delivery_date: date,
  litres,
  price_per_litre: PRICE,
});

describe("billing rules", () => {
  it("charges Rs 56 for each litre actually delivered", () => {
    const bill = computeBill([
      delivery("2026-12-01", 1),
      delivery("2026-12-02", 0.5),
      delivery("2026-12-03", 2),
    ]);
    expect(bill.litres).toBe(3.5);
    expect(bill.amount).toBe(196);
  });

  it("charges nothing when there are no confirmed deliveries", () => {
    expect(computeBill([]).amount).toBe(0);
  });

  it("never treats a paused day as delivered or pending", () => {
    const ctx = {
      today: "2026-12-07",
      delivered: new Set(["2026-12-04"]),
      pauses: [{ start_date: "2026-12-05", end_date: "2026-12-09" }],
    };
    expect(dayStatus("2026-12-05", ctx)).toBe("paused");
    expect(dayStatus("2026-12-07", ctx)).toBe("paused");
    expect(dayStatus("2026-12-04", ctx)).toBe("delivered");
  });

  it("resumes delivery automatically the day after a pause ends", () => {
    const ctx = {
      today: "2026-12-10",
      delivered: new Set<string>(),
      pauses: [{ start_date: "2026-12-05", end_date: "2026-12-09" }],
    };
    expect(dayStatus("2026-12-09", ctx)).toBe("paused");
    expect(dayStatus("2026-12-10", ctx)).toBe("pending");
    expect(dayStatus("2026-12-11", ctx)).toBe("upcoming");
  });

  it("ignores cancelled pauses", () => {
    const pauses = [
      { start_date: "2026-12-20", end_date: "2026-12-22", cancelled_at: "2026-12-13T00:00:00Z" },
    ];
    expect(pausedDaysInMonth(pauses, "2026-12")).toBe(0);
    expect(
      pausedDaysInMonth([{ start_date: "2026-11-29", end_date: "2026-12-02" }], "2026-12"),
    ).toBe(2);
  });
});

describe("India formatting", () => {
  it("formats rupees with Indian digit grouping", () => {
    expect(formatINR(123456)).toBe("₹1,23,456");
  });

  it("uses the Indian calendar day, not UTC", () => {
    expect(istToday(new Date("2026-12-12T19:59:00Z"))).toBe("2026-12-13");
  });

  it("exports one CSV line per household plus a total", () => {
    const csv = billsToCsv(
      [
        {
          household_name: "Rao, K",
          daily_litres: 0.5,
          delivered_days: 12,
          paused_days: 0,
          delivered_litres: 6,
          amount: 336,
        },
      ],
      "2026-12",
    );
    const lines = csv.split("\r\n");
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('"Rao, K",0.5,12,0,6,336.00');
  });
});
