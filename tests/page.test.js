// Checks on the page files themselves (no browser needed).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const html = read("index.html");
const css = read("style.css");
const scripts = ["app.js", "calc.js", "prices.js"].map((file) => [file, read(file)]);

test("A18: the page is set up for a 320 px to 375 px phone screen", () => {
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);

  // No element is given a fixed width wider than the narrowest phone.
  for (const match of css.matchAll(/(?<![-\w])width:\s*(\d+)px/g)) {
    assert.ok(Number(match[1]) <= 280, `fixed width ${match[0]} is too wide for a phone`);
  }

  // Grid columns fold into one column on a phone: each column's minimum fits in
  // 320 px minus the page padding (20 px on each side).
  const columns = [...css.matchAll(/minmax\(([\d.]+)rem/g)].map((m) => Number(m[1]));
  assert.ok(columns.length > 0);
  for (const rem of columns) {
    assert.ok(rem * 16 <= 320 - 40, `minmax(${rem}rem) is wider than a phone screen`);
  }

  // A large total wraps instead of pushing the page sideways: the label may wrap,
  // the amount may not.
  assert.match(css, /\.line\.total \{[^}]*flex-wrap:\s*wrap/);
  assert.doesNotMatch(css, /\.line\.total dt \{[^}]*white-space:\s*nowrap/);
  assert.match(css, /\.line dd \{[^}]*white-space:\s*nowrap/);

  // A number and its unit stay on one line.
  assert.match(html, /below 700&nbsp;m/);
  assert.match(html, /more than 300&nbsp;m/);
  const app = read("app.js");
  assert.match(app, /const NBSP = "\\u00a0";/);
  assert.ok(app.includes("${NBSP}kWh"), "app.js should keep kWh with its number");
  assert.ok(app.includes("${NBSP}A"), "app.js should keep A with its number");
});

test("A20: nothing is saved or sent anywhere", () => {
  const forbidden = [
    "fetch(",
    "XMLHttpRequest",
    "sendBeacon",
    "WebSocket",
    "localStorage",
    "sessionStorage",
    "indexedDB",
    "document.cookie",
  ];
  for (const [file, code] of scripts) {
    for (const word of forbidden) {
      assert.ok(!code.includes(word), `${file} uses ${word}`);
    }
  }

  // The form never posts anywhere, and the page loads nothing from other websites.
  assert.doesNotMatch(html, /<form[^>]*\saction=/);
  assert.doesNotMatch(html, /<(script|link|img|iframe)[^>]+(src|href)="https?:/);
  assert.doesNotMatch(css, /url\(["']?https?:/);
});

test("A2 (page): the form uses the Check button and shows errors in an alert", () => {
  assert.match(html, /<button type="submit">Check my bill<\/button>/);
  assert.match(html, /id="error" role="alert"/);
});

test("A25: the page says who it is for, that nothing is downloaded, and how to pick the area", () => {
  assert.match(html, /id="meter-note"[^>]*>For metered subscriptions only/);
  assert.match(html, /fixed amount for your amps/);
  assert.match(html, /Nothing to download/);
  assert.match(html, /id="area-hint"[^>]*>Not sure\? Choose Standard/);
  assert.match(html, /<summary>How is this calculated\?<\/summary>/);
});
