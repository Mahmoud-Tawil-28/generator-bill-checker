// One test per acceptance criterion in SPEC.md. Run with: npm test  (or: node --test)
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkBill,
  parseNumber,
  comparisonMessage,
  compareWithOwner,
  energyCost,
  explainBill,
  fixedFee,
  formatLL,
  MESSAGES,
} from "../calc.js";

const august = { amps: "5", price: "48,241" };

// R1
test("A1: readings 1,250 and 1,400 give 150 kWh used", () => {
  const result = checkBill({ last: "1,250", current: "1,400", ...august });
  assert.equal(result.ok, true);
  assert.equal(result.kwh, 150);
});

test("A2: this reading lower than last reading shows the error and no bill", () => {
  const result = checkBill({ last: "1,400", current: "1,250", ...august });
  assert.equal(result.ok, false);
  assert.equal(
    result.error,
    "This month's reading can't be lower than last month's. Check that the two readings aren't swapped.",
  );
  assert.equal(result.total, undefined);
});

test("A3: an empty or negative reading asks for a valid reading and shows no bill", () => {
  for (const [last, current] of [["", "1,400"], ["1,250", ""], ["-5", "1,400"], ["abc", "1,400"]]) {
    const result = checkBill({ last, current, ...august });
    assert.equal(result.ok, false, `expected an error for "${last}" and "${current}"`);
    assert.equal(result.error, MESSAGES.INVALID_READING);
    assert.equal(result.total, undefined);
  }
});

// R2
test("A4: 5 A has a fixed fee of LL 385,000", () => {
  assert.equal(fixedFee(5), 385000);
});

test("A5: 10 A has a fixed fee of LL 685,000", () => {
  assert.equal(fixedFee(10), 685000);
});

test("A6: 20 A has a fixed fee of LL 1,285,000", () => {
  assert.equal(fixedFee(20), 1285000);
});

// R3
test("A7: 150 kWh at the standard price LL 48,241 costs LL 7,236,150", () => {
  assert.equal(energyCost(150, 48241), 7236150);
});

test("A8: 150 kWh at the higher price LL 53,065 costs LL 7,959,750", () => {
  assert.equal(energyCost(150, 53065), 7959750);
});

// R4
test("A9: 150 kWh, 5 A, standard price LL 48,241 gives a bill of LL 7,621,150 (LBCI's example)", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: 48241 });
  assert.equal(result.ok, true);
  assert.equal(result.total, 7621150);
});

test("A10: 150 kWh, 5 A, higher price LL 53,065 gives a bill of LL 8,344,750", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: 53065 });
  assert.equal(result.ok, true);
  assert.equal(result.total, 8344750);
});

test("A11: readings with decimals give 150.5 kWh and a bill rounded to the nearest lira", () => {
  const result = checkBill({ last: "1,250.4", current: "1,400.9", ...august });
  assert.equal(result.ok, true);
  assert.equal(result.kwh, 150.5);
  assert.ok(Number.isInteger(result.total));
  assert.equal(result.total, 7645271); // 385,000 + round(150.5 x 48,241 = 7,260,270.5)
});

// R5 (the price-file parts are in prices.test.js)
test("A14: a price typed by the user is the one the bill uses", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: "60,000" });
  assert.equal(result.ok, true);
  assert.equal(result.energy, 9000000);
  assert.equal(result.total, 9385000);
});

// R6
test("A15: owner charged LL 8,000,000 on a LL 7,621,150 bill is LL 378,850 too much", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: 48241, ownerCharged: "8,000,000" });
  assert.equal(result.comparison.status, "over");
  assert.equal(result.comparison.difference, 378850);
  assert.equal(
    comparisonMessage(result.comparison),
    "You were charged LL 378,850 more than the official price.",
  );
});

test("A16: owner charged the same or less is not above the official price", () => {
  const same = compareWithOwner(7621150, 7621150);
  assert.equal(same.status, "equal");
  assert.equal(comparisonMessage(same), "Your bill matches the official price.");

  const less = compareWithOwner(7621150, 7500000);
  assert.equal(less.status, "under");
  assert.equal(
    comparisonMessage(less),
    "You were charged LL 121,150 less than the official price.",
  );
});

test("A17: an empty owner field shows no comparison", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: 48241, ownerCharged: "" });
  assert.equal(result.ok, true);
  assert.equal(result.comparison, null);
  assert.equal(comparisonMessage(result.comparison), "");
});

// R7
test("A19: amounts are shown with thousands separators and LL", () => {
  assert.equal(formatLL(7621150), "LL 7,621,150");
  assert.equal(formatLL(385000), "LL 385,000");
  assert.equal(formatLL(999), "LL 999");
  assert.equal(formatLL(1285000), "LL 1,285,000");
});

// Edge cases from the price rules
test("Edge: amps outside 5 to 30, or not a step of 5, are refused", () => {
  assert.throws(() => fixedFee(7), /INVALID_AMPS/);
  assert.throws(() => fixedFee(35), /INVALID_AMPS/);
});

test("Edge: a missing or zero price per kWh is refused", () => {
  for (const price of ["", "0", "-100", "abc"]) {
    const result = checkBill({ last: 1250, current: 1400, amps: 5, price });
    assert.equal(result.ok, false, `expected an error for price "${price}"`);
    assert.equal(result.error, MESSAGES.INVALID_PRICE);
  }
});

test("Edge: an owner amount that is not a number is refused", () => {
  const result = checkBill({ last: 1250, current: 1400, amps: 5, price: 48241, ownerCharged: "abc" });
  assert.equal(result.ok, false);
  assert.equal(result.error, MESSAGES.INVALID_OWNER);
});

test("Edge: the same reading twice gives 0 kWh and only the fixed fee", () => {
  const result = checkBill({ last: 1400, current: 1400, amps: 10, price: 48241 });
  assert.equal(result.kwh, 0);
  assert.equal(result.total, 685000);
});

test('Edge: "1e3", "0x10" and other odd text are refused, not read as numbers', () => {
  for (const text of ["1e3", "0x10", "-5", "+5", "abc", "Infinity", "1 250", "1.2.3", ".", ","]) {
    assert.ok(Number.isNaN(parseNumber(text)), `expected "${text}" to be refused`);
  }
  // What a bill really looks like still works.
  assert.equal(parseNumber("1,250"), 1250);
  assert.equal(parseNumber(" 1400.9 "), 1400.9);
  assert.equal(parseNumber("8,000,000"), 8000000);
  assert.equal(parseNumber("0"), 0);

  // "1e3" in a reading is an error, not 1000 kWh.
  const result = checkBill({ last: "1e3", current: "1,400", ...august });
  assert.equal(result.ok, false);
  assert.equal(result.error, MESSAGES.INVALID_READING);
});

test("Edge: a failed check says which fields the page should mark", () => {
  const price = checkBill({ last: 1250, current: 1400, amps: 5, price: "0" });
  assert.deepEqual(price.fields, ["price"]);

  const owner = checkBill({ last: 1250, current: 1400, amps: 5, price: 48241, ownerCharged: "abc" });
  assert.deepEqual(owner.fields, ["owner"]);

  const amps = checkBill({ last: 1250, current: 1400, amps: 7, price: 48241 });
  assert.deepEqual(amps.fields, ["amps"]);

  // Only the reading that is actually wrong.
  assert.deepEqual(checkBill({ last: "1,250", current: "", ...august }).fields, ["current"]);
  assert.deepEqual(checkBill({ last: "", current: "1,400", ...august }).fields, ["last"]);
  assert.deepEqual(checkBill({ last: "", current: "", ...august }).fields, ["last", "current"]);

  // A swap implicates both readings, which is what the message tells the user to check.
  assert.deepEqual(checkBill({ last: "1,400", current: "1,250", ...august }).fields, [
    "last",
    "current",
  ]);

  // A bill that works has nothing to mark.
  assert.equal(checkBill({ last: 1250, current: 1400, amps: 5, price: 48241 }).fields, undefined);
});

test('Edge: a comma is only a thousands separator, so "1400,5" is refused', () => {
  // Properly grouped commas, and a dot for the decimals, still work.
  assert.equal(parseNumber("1,250"), 1250);
  assert.equal(parseNumber("12,345.6"), 12345.6);
  assert.equal(parseNumber("8,000,000"), 8000000);
  assert.equal(parseNumber("1250.5"), 1250.5);

  // A decimal comma, or any other grouping, is not a number.
  for (const text of ["1400,5", "1250,5", "12,50", "1,25,0", "1,,2", "1,2345", "1234,567"]) {
    assert.ok(Number.isNaN(parseNumber(text)), `expected "${text}" to be refused`);
  }

  // The reading 1400,5 used to be read as 14,005 kWh and gave a bill ten times too
  // large. Now it is an error that says how to type it.
  const result = checkBill({ last: "0", current: "1400,5", ...august });
  assert.equal(result.ok, false);
  assert.equal(result.error, MESSAGES.BAD_COMMAS);
  assert.match(result.error, /dot for decimals/);
  assert.deepEqual(result.fields, ["current"]);
  assert.equal(result.total, undefined);

  // Caught in every field that takes a number, and only in the field that has it.
  assert.deepEqual(checkBill({ last: "1400,5", current: "1,500", ...august }).fields, ["last"]);
  assert.deepEqual(
    checkBill({ last: 1250, current: 1400, amps: 5, price: "48,24,1" }).fields,
    ["price"],
  );
  assert.deepEqual(
    checkBill({ last: 1250, current: 1400, amps: 5, price: 48241, ownerCharged: "8,00,000" })
      .fields,
    ["owner"],
  );

  // A dot in the same place is fine.
  const good = checkBill({ last: "0", current: "1400.5", ...august });
  assert.equal(good.ok, true);
  assert.equal(good.kwh, 1400.5);
});

// R9
test("A23: the explanation shows each step with the user's own numbers", () => {
  const NBSP = "\u00a0";
  const result = checkBill({ last: "1,250", current: "1,400", ...august });
  assert.equal(result.ok, true);
  const steps = explainBill(result);
  assert.equal(steps.kwh, `1,400 − 1,250 = 150${NBSP}kWh`);
  assert.equal(steps.energy, `150${NBSP}kWh × LL\u00a048,241 = LL\u00a07,236,150`);
  assert.equal(steps.fee, `5${NBSP}A = LL\u00a0385,000`);
  assert.equal(steps.total, "LL\u00a0385,000 + LL\u00a07,236,150 = LL\u00a07,621,150");
});

test("A23: the explanation adds up when the price per kWh has decimals", () => {
  const NBSP = "\u00a0";
  const result = checkBill({ last: "1,250", current: "1,400", amps: "5", price: "48,241.5" });
  assert.equal(result.ok, true);
  assert.equal(result.energy, 7236225);
  // The price is shown in full, so the line multiplies out to the energy cost beside it.
  const steps = explainBill(result);
  assert.equal(steps.energy, `150${NBSP}kWh × LL${NBSP}48,241.5 = LL${NBSP}7,236,225`);
});

test("A23: the explanation adds up to the bill for decimals and large subscriptions", () => {
  const result = checkBill({ last: "1,250", current: "1,400.5", amps: "30", price: "53,065" });
  assert.equal(result.ok, true);
  const steps = explainBill(result);
  assert.equal(steps.kwh, "1,400.5 − 1,250 = 150.5\u00a0kWh");
  assert.equal(steps.fee, "30\u00a0A = LL\u00a01,885,000");
  assert.ok(steps.total.endsWith(`= ${formatLL(result.total).replace(" ", "\u00a0")}`));
});
