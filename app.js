// Connects the page to calc.js and prices.js. No data is saved or sent anywhere.
import {
  AMP_OPTIONS,
  checkBill,
  comparisonMessage,
  explainBill,
  formatKwh,
  formatLL,
  formatPrice,
} from "./calc.js";
import { findMonth, initialState, monthsNewestFirst, priceFor } from "./prices.js";

const $ = (id) => document.getElementById(id);
const FIELD_IDS = ["last", "current", "amps", "price", "owner"];

// A18: keeps a number and its unit on one line, so "150 kWh" never splits.
const NBSP = "\u00a0";

// A13: the standard price applies unless the user picks the higher one.
function selectedArea() {
  for (const radio of document.querySelectorAll('input[name="area"]')) {
    if (radio.checked) return radio.value;
  }
  return "standard";
}

// A12, A13, A21: fill the price field from the chosen month and area.
function fillPrice() {
  const entry = findMonth($("month").value);
  if (!entry) return;
  $("price").value = priceFor(entry, selectedArea()).toLocaleString("en-US");
  $("source").textContent = entry.source;
}

// A24: where the price per kWh came from: the chosen month's official price, or the user's own.
function priceSource(pricePerKwh) {
  const entry = findMonth($("month").value);
  const area = selectedArea();
  if (entry && priceFor(entry, area) === pricePerKwh) {
    return `the official ${area} price for ${entry.label} (${entry.source})`;
  }
  return "the price you typed, not the month's official price";
}

// A22: an old bill must never sit on screen next to inputs the user has changed.
function hideResult() {
  $("result").hidden = true;
  $("r-compare").hidden = true;
  $("r-compare").textContent = "";
}

function setUp() {
  for (const amps of AMP_OPTIONS) {
    $("amps").add(new Option(`${amps}${NBSP}A`, String(amps)));
  }
  for (const entry of monthsNewestFirst()) {
    $("month").add(new Option(entry.label, entry.month));
  }

  const start = initialState();
  $("month").value = start.month;
  fillPrice();

  // Typing in any field hides the old result (A22). The month and area also refill the price.
  $("bill-form").addEventListener("input", hideResult);
  $("month").addEventListener("change", () => {
    fillPrice();
    hideResult();
  });
  for (const radio of document.querySelectorAll('input[name="area"]')) {
    radio.addEventListener("change", () => {
      fillPrice();
      hideResult();
    });
  }
  $("bill-form").addEventListener("submit", onCheck);
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
  $("result").hidden = true;
}

function clearError() {
  $("error").textContent = "";
  $("error").hidden = true;
  for (const id of FIELD_IDS) {
    $(id).removeAttribute("aria-invalid");
  }
}

// calc.js says which fields are wrong, so the wording of a message can change freely.
function markInvalid(fields) {
  for (const id of fields || []) {
    const field = $(id);
    if (field) field.setAttribute("aria-invalid", "true");
  }
}

function onCheck(event) {
  event.preventDefault();
  clearError();

  const result = checkBill({
    last: $("last").value,
    current: $("current").value,
    amps: $("amps").value,
    price: $("price").value,
    ownerCharged: $("owner").value,
  });

  if (!result.ok) {
    markInvalid(result.fields);
    showError(result.error);
    return;
  }

  // Show the slip before filling it, so the live region announces the bill.
  $("result").hidden = false;

  $("r-kwh").textContent = `${formatKwh(result.kwh)}${NBSP}kWh`;
  $("r-energy-label").textContent =
    `${formatKwh(result.kwh)}${NBSP}kWh × ${formatPrice(result.pricePerKwh)}`;
  $("r-energy").textContent = formatLL(result.energy);
  $("r-fee-label").textContent = `Fixed fee, ${$("amps").value}${NBSP}A`;
  $("r-fee").textContent = formatLL(result.fee);
  $("r-total").textContent = formatLL(result.total);

  // R9 (A23, A24): the same bill, step by step, with the user's own numbers.
  const steps = explainBill(result);
  $("how-kwh").textContent = steps.kwh;
  $("how-energy").textContent = steps.energy;
  $("how-fee").textContent = steps.fee;
  $("how-total").textContent = steps.total;
  $("how-source").textContent = priceSource(result.pricePerKwh);

  const verdict = $("r-compare");
  if (result.comparison) {
    verdict.textContent = comparisonMessage(result.comparison);
    verdict.className = `verdict ${result.comparison.status === "over" ? "over" : "ok"}`;
    verdict.hidden = false;
  } else {
    verdict.textContent = "";
    verdict.hidden = true;
  }

  const reduceMotion = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
  $("result").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
}

setUp();
