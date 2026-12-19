// A12, A13, A21, A22, A23, A24 and the A2/A15/A17 results as they appear on the page.
// app.js is loaded against the fake page in tests/fake-dom.js, so no browser is needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { installFakeDom } from "./fake-dom.js";
import { PRICES, latestMonth, monthsNewestFirst } from "../prices.js";

const NBSP = "\u00a0";
const newest = latestMonth(PRICES);
const august = PRICES.find((entry) => entry.month === "2026-08");

// app.js runs setUp() when it loads, so each test needs its own module instance.
// The query string gives a fresh one, because Node keys the module cache by full URL.
let instance = 0;
async function freshApp() {
  const dom = installFakeDom();
  await import(`../app.js?fresh=${instance++}`);
  return dom;
}

function fillValidBill(dom, { amps = "5", price = "48,241", owner = "" } = {}) {
  dom.set("last", "1,250");
  dom.set("current", "1,400");
  dom.set("amps", amps);
  dom.set("price", price);
  dom.set("owner", owner);
}

test("A12: the page opens on the newest month and its standard price", async () => {
  const dom = await freshApp();
  assert.equal(dom.get("month").value, newest.month);
  assert.equal(dom.get("price").value, newest.standard.toLocaleString("en-US"));
  assert.equal(dom.get("source").textContent, newest.source);
});

test("A13: switching to the higher price changes the price field", async () => {
  const dom = await freshApp();
  dom.choose("higher");
  assert.equal(dom.get("price").value, newest.higher.toLocaleString("en-US"));
  dom.choose("standard");
  assert.equal(dom.get("price").value, newest.standard.toLocaleString("en-US"));
});

test("A21: picking an older month shows that month's price for the chosen area", async () => {
  const dom = await freshApp();

  // Every month in the prices file is offered, newest first.
  assert.deepEqual(
    dom.get("month").options.map((option) => option.value),
    monthsNewestFirst().map((entry) => entry.month),
  );

  dom.chooseMonth("2026-08");
  assert.equal(dom.get("price").value, august.standard.toLocaleString("en-US"));
  assert.equal(dom.get("source").textContent, august.source);

  dom.choose("higher");
  assert.equal(dom.get("price").value, august.higher.toLocaleString("en-US"));
});

test("A22: changing any field hides the old result until Check is pressed again", async () => {
  const dom = await freshApp();

  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("result").hidden, false, "the result should show after Check");

  dom.type("last", "1,260");
  assert.equal(dom.get("result").hidden, true, "typing a reading should hide the old result");
  assert.equal(dom.get("r-compare").hidden, true);

  // Each of the other fields, the month and the area hide it too.
  for (const id of ["current", "price", "owner", "amps"]) {
    fillValidBill(dom);
    dom.submit();
    assert.equal(dom.get("result").hidden, false);
    dom.type(id, id === "amps" ? "10" : "1,500");
    assert.equal(dom.get("result").hidden, true, `changing ${id} should hide the old result`);
  }

  fillValidBill(dom);
  dom.submit();
  dom.chooseMonth("2026-08");
  assert.equal(dom.get("result").hidden, true, "changing the month should hide the old result");

  fillValidBill(dom);
  dom.submit();
  dom.choose("higher");
  assert.equal(dom.get("result").hidden, true, "changing the area should hide the old result");

  // And Check works again afterwards.
  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("result").hidden, false);
});

test("A2 (page): a reading that is too low shows the error in the alert and no bill", async () => {
  const dom = await freshApp();
  fillValidBill(dom);
  dom.set("last", "1,400");
  dom.set("current", "1,250");
  dom.submit();

  assert.equal(dom.get("error").hidden, false);
  assert.equal(
    dom.get("error").textContent,
    "This month's reading can't be lower than last month's. Check that the two readings aren't swapped.",
  );
  assert.equal(dom.get("result").hidden, true);
  assert.equal(dom.get("last").getAttribute("aria-invalid"), "true");
  assert.equal(dom.get("current").getAttribute("aria-invalid"), "true");

  // A valid check clears the error and the marks.
  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("error").hidden, true);
  assert.equal(dom.get("last").getAttribute("aria-invalid"), null);
  assert.equal(dom.get("current").getAttribute("aria-invalid"), null);
});

test("A2 (page): only the field that is wrong is marked", async () => {
  const dom = await freshApp();
  fillValidBill(dom, { price: "0" });
  dom.submit();

  assert.equal(dom.get("error").hidden, false);
  assert.equal(dom.get("price").getAttribute("aria-invalid"), "true");
  assert.equal(dom.get("last").getAttribute("aria-invalid"), null);
  assert.equal(dom.get("owner").getAttribute("aria-invalid"), null);
});

test("A15 (page): the slip shows the bill and how much extra the owner charged", async () => {
  const dom = await freshApp();
  fillValidBill(dom, { owner: "8,000,000" });
  dom.submit();

  assert.equal(dom.get("result").hidden, false);
  assert.equal(dom.get("r-kwh").textContent, `150${NBSP}kWh`);
  assert.equal(dom.get("r-energy-label").textContent, `150${NBSP}kWh × LL 48,241`);
  assert.equal(dom.get("r-energy").textContent, "LL 7,236,150");
  assert.equal(dom.get("r-fee-label").textContent, `Fixed fee, 5${NBSP}A`);
  assert.equal(dom.get("r-fee").textContent, "LL 385,000");
  assert.equal(dom.get("r-total").textContent, "LL 7,621,150");

  assert.equal(dom.get("r-compare").hidden, false);
  assert.equal(
    dom.get("r-compare").textContent,
    "You were charged LL 378,850 more than the official price.",
  );
  assert.equal(dom.get("r-compare").className, "verdict over");
});

test("A17 (page): an empty owner field shows no comparison", async () => {
  const dom = await freshApp();
  fillValidBill(dom, { owner: "" });
  dom.submit();

  assert.equal(dom.get("result").hidden, false);
  assert.equal(dom.get("r-total").textContent, "LL 7,621,150");
  assert.equal(dom.get("r-compare").hidden, true);
  assert.equal(dom.get("r-compare").textContent, "");
});

test("Edge: the result is shown before it is filled in, so it is announced", async () => {
  const dom = await freshApp();
  fillValidBill(dom);
  dom.submit();

  const shown = dom.log.findIndex(
    (write) => write.id === "result" && write.prop === "hidden" && write.value === false,
  );
  const filled = dom.log.findIndex((write) => write.id === "r-total" && write.prop === "textContent");
  assert.ok(shown !== -1 && filled !== -1);
  assert.ok(shown < filled, "#result must be shown before #r-total is written");
});

test("Edge: the page scrolls smoothly only when reduced motion is not preferred", async () => {
  const dom = await freshApp();
  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("result").scrollCalls.at(-1).behavior, "smooth");

  dom.setReduceMotion(true);
  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("result").scrollCalls.at(-1).behavior, "auto");
});

test("Edge: with no area checked the page uses the standard price", async () => {
  const dom = await freshApp();
  dom.uncheckAllAreas();
  dom.chooseMonth("2026-08");
  assert.equal(dom.get("price").value, august.standard.toLocaleString("en-US"));

  fillValidBill(dom);
  dom.submit();
  assert.equal(dom.get("result").hidden, false);
  assert.equal(dom.get("r-total").textContent, "LL 7,621,150");
});

test("A23 (page): \"How is this calculated?\" shows the user's own numbers", async () => {
  const dom = await freshApp();
  fillValidBill(dom);
  dom.submit();

  assert.equal(dom.get("result").hidden, false);
  assert.equal(dom.get("how-kwh").textContent, `1,400 − 1,250 = 150${NBSP}kWh`);
  assert.equal(dom.get("how-energy").textContent, `150${NBSP}kWh × LL\u00a048,241 = LL\u00a07,236,150`);
  assert.equal(dom.get("how-fee").textContent, `5${NBSP}A = LL\u00a0385,000`);
  assert.equal(dom.get("how-total").textContent, "LL\u00a0385,000 + LL\u00a07,236,150 = LL\u00a07,621,150");
});

test("A24 (page): the explanation says where the price per kWh came from", async () => {
  const dom = await freshApp();
  dom.chooseMonth("2026-08");
  fillValidBill(dom, { price: august.standard.toLocaleString("en-US") });
  dom.submit();
  const official = dom.get("how-source").textContent;
  assert.ok(official.includes("standard"), official);
  assert.ok(official.includes(august.label), official);
  assert.ok(official.includes(august.source), official);

  dom.choose("higher");
  fillValidBill(dom, { price: august.higher.toLocaleString("en-US") });
  dom.submit();
  assert.ok(dom.get("how-source").textContent.includes("higher"));

  fillValidBill(dom, { price: "50,000" });
  dom.submit();
  assert.equal(dom.get("how-source").textContent, "the price you typed, not the month's official price");
});
