import { test } from "node:test";
import assert from "node:assert/strict";
import { PRICES, initialState, latestMonth, priceFor } from "../prices.js";

test("A12: when the page opens, the price is the newest month's standard price", () => {
  const newest = latestMonth(PRICES);
  const start = initialState(PRICES);
  assert.equal(start.month, newest.month);
  assert.equal(start.area, "standard");
  assert.equal(start.price, newest.standard);

  // The newest month wins even if the list is typed in another order.
  const shuffled = [
    { month: "2026-08", standard: 1, higher: 2 },
    { month: "2026-12", standard: 3, higher: 4 },
    { month: "2026-11", standard: 5, higher: 6 },
  ];
  assert.equal(initialState(shuffled).month, "2026-12");
  assert.equal(initialState(shuffled).price, 3);
});

test("A13: switching to the higher price shows that month's higher price", () => {
  const newest = latestMonth(PRICES);
  assert.equal(priceFor(newest, "higher"), newest.higher);
  assert.notEqual(priceFor(newest, "higher"), priceFor(newest, "standard"));
});

test("Prices file: every month has a standard price, a higher price and a source", () => {
  for (const entry of PRICES) {
    assert.match(entry.month, /^\d{4}-\d{2}$/);
    assert.ok(entry.standard > 0, `${entry.label} standard price`);
    assert.ok(entry.higher >= entry.standard, `${entry.label} higher price`);
    assert.ok(entry.source.length > 0, `${entry.label} source`);
  }
});
