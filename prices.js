// Official generator prices per kWh, in Lebanese lira.
// Add the new month at the top every month, from the Ministry of Energy and Water's announcement.
// standard: cities and areas below 700 m
// higher:   villages above 700 m, or a city where the network runs more than 300 m

export const PRICES = [
  {
    month: "2026-11",
    label: "November 2026",
    standard: 50382,
    higher: 55420,
    source:
      "Ministry of Energy and Water announcement, 26 November 2026, as reported by MTV Lebanon",
  },
  {
    month: "2026-10",
    label: "October 2026",
    standard: 52622,
    higher: 57884,
    source:
      "Ministry of Energy and Water announcement, 30 October 2026, as reported by IMLebanon",
  },
  {
    month: "2026-09",
    label: "September 2026",
    standard: 52840,
    higher: 58124,
    source:
      "Ministry of Energy and Water announcement, 1 October 2026, as reported by Al Manar",
  },
  {
    month: "2026-08",
    label: "August 2026",
    standard: 48241,
    higher: 53065,
    source: "LBCI report on the August 2026 tariff, September 2026",
  },
];

// R5: the newest month in the list, whatever order it was typed in.
export function latestMonth(list = PRICES) {
  if (!list.length) return null;
  return [...list].sort((a, b) => b.month.localeCompare(a.month))[0];
}

export function monthsNewestFirst(list = PRICES) {
  return [...list].sort((a, b) => b.month.localeCompare(a.month));
}

export function findMonth(month, list = PRICES) {
  return list.find((entry) => entry.month === month) || null;
}

// R5: the price for one month and area ("standard" or "higher").
export function priceFor(entry, area) {
  if (!entry) return null;
  return area === "higher" ? entry.higher : entry.standard;
}

// R5: what the form shows when the page opens.
export function initialState(list = PRICES) {
  const newest = latestMonth(list);
  return {
    month: newest ? newest.month : "",
    area: "standard",
    price: priceFor(newest, "standard"),
  };
}
