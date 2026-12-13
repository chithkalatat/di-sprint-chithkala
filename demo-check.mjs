import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const { window: w } = new JSDOM(readFileSync("public/demo.html", "utf8"), {
  url: "https://demo.example/demo.html",
  runScripts: "dangerously",
  beforeParse(win) {
    win.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    win.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
  },
});
try {
  const $ = (q) => w.document.querySelector(q);
  const click = (text) => {
    const b = [...w.document.querySelectorAll("button")].find(
      (el) => el.textContent.trim() === text,
    );
    assert.ok(b, text);
    b.click();
  };
  const row = () => $('[data-name="Rao"]');
  const value = () => row().cells[4].textContent;
  assert.equal(w.document.querySelectorAll("[data-name]").length, 8);
  const before = value();
  click("Household");
  const s = $("select");
  s.value = "1";
  s.dispatchEvent(new w.Event("change"));
  click("Pause deliveries");
  click("Confirm pause");
  click("Delivery");
  assert.match(row().textContent, /Paused/);
  click("Household");
  click("Resume today");
  click("Delivery");
  row().querySelector("button").click();
  click("Owner");
  assert.equal(Number(value().replace(/\D/g, "")), Number(before.replace(/\D/g, "")) + 28);
  click("Delivery");
  row().querySelector("button").click();
  click("Owner");
  assert.equal(value(), before);
  console.log("Demo passed: 8 homes, pause, skip, resume, charge, undo.");
  const day = "2026-11-30";
  const ledger = w.seed(day);
  for (let i = 0; i < 8; i++) w.change(ledger, { op: "done", i, a: day }, day);
  const bills = Array.from({ length: 8 }, (_, i) => w.bill(ledger, i, "2026-11"));
  assert.deepEqual(
    bills.map((x) => x.total),
    [1680, 840, 3360, 1400, 2520, 840, 1680, 3024],
  );
  assert.equal(
    bills.reduce((n, x) => n + x.total, 0),
    15344,
  );
  assert.equal(
    bills.reduce((n, x) => n + x.litres, 0),
    274,
  );
  assert.throws(() => w.change(ledger, { op: "pause", i: 1, a: day, b: day }, day));
  const date = "2026-11-05",
    sample = w.seed(date);
  assert.throws(() => w.change(sample, { op: "done", i: 3, a: date }, date));
  assert.throws(() =>
    w.change(sample, { op: "pause", i: 3, a: "2026-11-09", b: "2026-11-10" }, date),
  );
  assert.throws(() => w.change(sample, { op: "pause", i: 1, a: "2026-11-11", b: date }, date));
  const span = { i: 1, a: day, b: "2026-12-02" };
  w.change(sample, { ...span, op: "pause" }, date);
  assert.equal(w.deliveryStatus(sample, 1, "2026-12-02"), "Paused");
  assert.equal(w.deliveryStatus(sample, 1, day), "Paused");
  w.change(sample, { ...span, op: "resume" }, "2026-12-01");
  assert.equal(w.deliveryStatus(sample, 1, day), "Paused");
  assert.notEqual(w.deliveryStatus(sample, 1, "2026-12-02"), "Paused");
  for (let n = 0; n < 2; n++) w.change(sample, { op: "done", i: 1, a: date }, date);
  assert.equal(w.bill(sample, 1, "2026-11").total, 140);
  console.log("Passed: INR 15,344, 274 L, duplicate taps, pause conflicts, cross-month resume.");
} finally {
  w.close();
}
