// All bill calculations. Plain functions, no browser code, so the tests can run in Node.
// Rules come from the Ministry of Energy and Water's monthly tariff (see SPEC.md).

export const FEE_5A = 385000;
export const FEE_10A = 685000;
export const FEE_PER_EXTRA_5A = 300000;
export const AMP_OPTIONS = [5, 10, 15, 20, 25, 30];

export const MESSAGES = {
  INVALID_READING: "Enter both meter readings as numbers, 0 or more.",
  READING_LOWER: "This month's reading can't be lower than last month's.",
  INVALID_PRICE: "Enter the price per kWh as a number above 0.",
  INVALID_OWNER: "Enter what the owner charged as a number, or leave it empty.",
  INVALID_AMPS: "Choose your amps: 5, 10, 15, 20, 25 or 30.",
};

// Turns what the user typed ("1,250", " 1400.9 ") into a number. Empty or not a number gives NaN.
export function parseNumber(text) {
  if (text === null || text === undefined) return NaN;
  const cleaned = String(text).replace(/,/g, "").trim();
  if (cleaned === "") return NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

function isValidReading(value) {
  return Number.isFinite(value) && value >= 0;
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

// R4: the whole check. Takes raw text from the form (or numbers) and returns
// either { ok: true, ... } or { ok: false, error: "<message>" }.
export function checkBill({ last, current, amps, price, ownerCharged }) {
  const lastValue = typeof last === "number" ? last : parseNumber(last);
  const currentValue = typeof current === "number" ? current : parseNumber(current);
  const priceValue = typeof price === "number" ? price : parseNumber(price);
  const ampsValue = Number(amps);

  let ownerValue = null;
  if (ownerCharged !== undefined && ownerCharged !== null && String(ownerCharged).trim() !== "") {
    ownerValue = typeof ownerCharged === "number" ? ownerCharged : parseNumber(ownerCharged);
    if (Number.isNaN(ownerValue) || ownerValue < 0) {
      return { ok: false, error: MESSAGES.INVALID_OWNER };
    }
  }

  try {
    const kwh = kwhUsed(lastValue, currentValue);
    const fee = fixedFee(ampsValue);
    const energy = energyCost(kwh, priceValue);
    const total = fee + energy;
    return {
      ok: true,
      kwh,
      pricePerKwh: priceValue,
      fee,
      energy,
      total,
      comparison: compareWithOwner(total, ownerValue),
    };
  } catch (error) {
    return { ok: false, error: MESSAGES[error.message] || MESSAGES.INVALID_READING };
  }
}

// R6: the sentence shown under the bill.
export function comparisonMessage(comparison) {
  if (!comparison) return "";
  if (comparison.status === "over") {
    return `You were charged ${formatLL(comparison.difference)} more than the official price.`;
  }
  if (comparison.status === "under") {
    return `Your bill is ${formatLL(comparison.difference)} below the official price.`;
  }
  return "Your bill matches the official price.";
}
