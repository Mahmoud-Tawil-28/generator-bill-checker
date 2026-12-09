// Connects the page to calc.js and prices.js. No data is saved or sent anywhere.
import { AMP_OPTIONS, checkBill, comparisonMessage, formatKwh, formatLL } from "./calc.js";
import { findMonth, initialState, monthsNewestFirst, priceFor } from "./prices.js";

const $ = (id) => document.getElementById(id);

function selectedArea() {
  return document.querySelector('input[name="area"]:checked').value;
}

function fillPrice() {
  const entry = findMonth($("month").value);
  if (!entry) return;
  $("price").value = priceFor(entry, selectedArea()).toLocaleString("en-US");
  $("source").textContent = entry.source;
}

function setUp() {
  for (const amps of AMP_OPTIONS) {
    $("amps").add(new Option(`${amps} A`, String(amps)));
  }
  for (const entry of monthsNewestFirst()) {
    $("month").add(new Option(entry.label, entry.month));
  }

  const start = initialState();
  $("month").value = start.month;
  fillPrice();

  $("month").addEventListener("change", fillPrice);
  for (const radio of document.querySelectorAll('input[name="area"]')) {
    radio.addEventListener("change", fillPrice);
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
  for (const id of ["last", "current", "price", "owner"]) {
    $(id).removeAttribute("aria-invalid");
  }
}

function markInvalid(message) {
  const fieldsByMessage = {
    "reading": ["last", "current"],
    "price per kWh": ["price"],
    "owner": ["owner"],
  };
  for (const [word, ids] of Object.entries(fieldsByMessage)) {
    if (message.includes(word)) {
      for (const id of ids) $(id).setAttribute("aria-invalid", "true");
    }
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
    markInvalid(result.error);
    showError(result.error);
    return;
  }

  $("r-kwh").textContent = `${formatKwh(result.kwh)} kWh`;
  $("r-energy-label").textContent = `${formatKwh(result.kwh)} kWh × ${formatLL(result.pricePerKwh)}`;
  $("r-energy").textContent = formatLL(result.energy);
  $("r-fee-label").textContent = `Fixed fee, ${$("amps").value} A`;
  $("r-fee").textContent = formatLL(result.fee);
  $("r-total").textContent = formatLL(result.total);

  const verdict = $("r-compare");
  if (result.comparison) {
    verdict.textContent = comparisonMessage(result.comparison);
    verdict.className = `verdict ${result.comparison.status === "over" ? "over" : "ok"}`;
    verdict.hidden = false;
  } else {
    verdict.textContent = "";
    verdict.hidden = true;
  }

  $("result").hidden = false;
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
}

setUp();
