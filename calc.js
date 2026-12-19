// All bill calculations. Plain functions, no browser code, so the tests can run in Node.
// Rules come from the Ministry of Energy and Water's monthly tariff (see SPEC.md).

export const FEE_5A = 385000;
export const FEE_10A = 685000;
export const FEE_PER_EXTRA_5A = 300000;
export const AMP_OPTIONS = [5, 10, 15, 20, 25, 30];

// Keeps a number and its unit on one line ("150 kWh", "5 A").
const NBSP = "\u00a0";

// Every message says what is wrong, then how to put it right.
export const MESSAGES = {
  INVALID_READING:
    "A meter reading is missing or is not a number. Type both readings as numbers, 0 or more.",
  READING_LOWER:
    "This month's reading can't be lower than last month's. Check that the two readings aren't swapped.",
  INVALID_PRICE:
    "The price per kWh is missing or is not above 0. Type the price from your bill, or pick a month to fill it in.",
  INVALID_OWNER:
    "What the owner charged is not a number. Type the amount in lira, or leave the field empty to skip the comparison.",
  INVALID_AMPS: "No subscription size is chosen. Pick your amps: 5, 10, 15, 20, 25 or 30.",
  BAD_COMMAS:
    "A comma is in the wrong place. Use a comma only between groups of 3 digits, and a dot for decimals, like 1,250.5.",
};

// Which fields the page should mark when a check fails. The ids are the inputs in index.html,
// so app.js needs no table of its own.
export const FIELDS_BY_CODE = {
  INVALID_READING: ["last", "current"],
  READING_LOWER: ["last", "current"],
  INVALID_PRICE: ["price"],
  INVALID_OWNER: ["owner"],
  INVALID_AMPS: ["amps"],
};

// What a number may look like: digits, commas only between groups of exactly 3 digits,
// and at most one dot for the decimals. So "1,250" and "12,345.6" are numbers, while
// "1e3", "0x10" and the decimal comma in "1400,5" are not.
const NUMBER_SHAPE = /^(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d*)?$|^\.\d+$/;

// Digits, commas and at most one dot, whatever order they come in.
const DIGITS_COMMAS_DOT = /^[\d,]*(?:\.\d*)?$/;

// Turns what the user typed ("1,250", " 1400.9 ") into a number. Anything that is not
// shaped like a number gives NaN.
export function parseNumber(text) {
  if (text === null || text === undefined) return NaN;
  const cleaned = String(text).trim();
  if (!NUMBER_SHAPE.test(cleaned)) return NaN;
  const value = Number(cleaned.replace(/,/g, ""));
  return Number.isFinite(value) ? value : NaN;
}

// True when the text is only digits, commas and a dot, but a comma is not a thousands
// separator ("1400,5", "12,50"). Stripping such a comma would silently multiply the
// bill, so the page says so instead.
export function hasMisplacedCommas(text) {
  if (text === null || text === undefined) return false;
  const cleaned = String(text).trim();
  if (!cleaned.includes(",")) return false;
  if (!/\d/.test(cleaned)) return false;
  if (!DIGITS_COMMAS_DOT.test(cleaned)) return false;
  return !NUMBER_SHAPE.test(cleaned);
}

function isValidReading(value) {
  return Number.isFinite(value) && value >= 0;
}

// Which reading the user has to put right.
function readingFields(last, current) {
  const bad = [];
  if (!isValidReading(last)) bad.push("last");
  if (!isValidReading(current)) bad.push("current");
  return bad.length ? bad : ["last", "current"];
}

// R1: kWh used between two readings, kept to 2 decimals.
export function kwhUsed(last, current) {
  if (!isValidReading(last) || !isValidReading(current)) {
    throw new Error("INVALID_READING");
  }
  if (current < last) {
    throw new Error("READING_LOWER");
  }
  return Math.round((current - last) * 100) / 100;
}

// R2: fixed monthly fee for the subscription's amps.
export function fixedFee(amps) {
  if (!AMP_OPTIONS.includes(amps)) {
    throw new Error("INVALID_AMPS");
  }
  if (amps === 5) return FEE_5A;
  return FEE_10A + ((amps - 10) / 5) * FEE_PER_EXTRA_5A;
}

// R3: energy cost, rounded to the nearest lira.
export function energyCost(kwh, pricePerKwh) {
  if (!Number.isFinite(pricePerKwh) || pricePerKwh <= 0) {
    throw new Error("INVALID_PRICE");
  }
  return Math.round(kwh * pricePerKwh);
}

// R6: compare the official bill with what the owner charged.
// Returns null when the owner amount is empty.
export function compareWithOwner(bill, ownerCharged) {
  if (ownerCharged === null || ownerCharged === undefined || Number.isNaN(ownerCharged)) {
    return null;
  }
  const difference = Math.round(ownerCharged) - bill;
  if (difference > 0) return { status: "over", difference };
  if (difference < 0) return { status: "under", difference: -difference };
  return { status: "equal", difference: 0 };
}

// R7: "LL 7,621,150"
export function formatLL(amount) {
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `LL ${sign}${digits}`;
}

export function formatKwh(kwh) {
  return kwh.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

// R9 (A23): the price per kWh is a rate the user may type with decimals, not a billed
// amount, so it is shown in full. Rounding it to whole lira would make the explanation
// contradict itself: at LL 48,241.5 the energy cost of 150 kWh is LL 7,236,225, but a
// rounded "LL 48,242" on the same line multiplies out to LL 7,236,300.
export function formatPrice(pricePerKwh) {
  return `LL ${pricePerKwh.toLocaleString("en-US", { maximumFractionDigits: 20 })}`;
}

// R4: the whole check. Takes raw text from the form (or numbers) and returns
// either { ok: true, ... } or { ok: false, error: "<message>", fields: ["<id>"] }.
export function checkBill({ last, current, amps, price, ownerCharged }) {
  const lastValue = typeof last === "number" ? last : parseNumber(last);
  const currentValue = typeof current === "number" ? current : parseNumber(current);
  const priceValue = typeof price === "number" ? price : parseNumber(price);
  const ampsValue = Number(amps);

  // A decimal comma is refused outright: it is the one wrong input that would otherwise
  // produce a plausible bill ten times too large.
  const commaFields = [
    ["last", last],
    ["current", current],
    ["price", price],
    ["owner", ownerCharged],
  ]
    .filter(([, value]) => hasMisplacedCommas(value))
    .map(([id]) => id);
  if (commaFields.length) {
    return { ok: false, error: MESSAGES.BAD_COMMAS, fields: commaFields };
  }

  let ownerValue = null;
  if (ownerCharged !== undefined && ownerCharged !== null && String(ownerCharged).trim() !== "") {
    ownerValue = typeof ownerCharged === "number" ? ownerCharged : parseNumber(ownerCharged);
    if (Number.isNaN(ownerValue) || ownerValue < 0) {
      return { ok: false, error: MESSAGES.INVALID_OWNER, fields: FIELDS_BY_CODE.INVALID_OWNER };
    }
  }

  try {
    const kwh = kwhUsed(lastValue, currentValue);
    const fee = fixedFee(ampsValue);
    const energy = energyCost(kwh, priceValue);
    const total = fee + energy;
    return {
      ok: true,
      last: lastValue,
      current: currentValue,
      amps: ampsValue,
      kwh,
      pricePerKwh: priceValue,
      fee,
      energy,
      total,
      comparison: compareWithOwner(total, ownerValue),
    };
  } catch (error) {
    const code = MESSAGES[error.message] ? error.message : "INVALID_READING";
    const fields =
      code === "INVALID_READING" ? readingFields(lastValue, currentValue) : FIELDS_BY_CODE[code];
    return { ok: false, error: MESSAGES[code], fields };
  }
}

// R9 (A23): the same bill written out step by step with the user's own numbers, so they
// can redo it by hand and compare each line with their printed bill. Takes the result of
// a successful checkBill().
export function explainBill({ last, current, amps, kwh, pricePerKwh, energy, fee, total }) {
  const kwhText = `${formatKwh(kwh)}${NBSP}kWh`;
  // "LL" stays on the same line as its amount when a long sum wraps on a phone.
  const money = (amount) => formatLL(amount).replace(" ", NBSP);
  const price = formatPrice(pricePerKwh).replace(" ", NBSP);
  return {
    kwh: `${formatKwh(current)} − ${formatKwh(last)} = ${kwhText}`,
    energy: `${kwhText} × ${price} = ${money(energy)}`,
    fee: `${amps}${NBSP}A = ${money(fee)}`,
    total: `${money(fee)} + ${money(energy)} = ${money(total)}`,
  };
}

// R6: the sentence shown under the bill.
export function comparisonMessage(comparison) {
  if (!comparison) return "";
  if (comparison.status === "over") {
    return `You were charged ${formatLL(comparison.difference)} more than the official price.`;
  }
  if (comparison.status === "under") {
    return `You were charged ${formatLL(comparison.difference)} less than the official price.`;
  }
  return "Your bill matches the official price.";
}
