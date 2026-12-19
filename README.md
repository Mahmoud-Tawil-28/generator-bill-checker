# Generator Bill Checker

Check your monthly generator bill in Lebanon against the official price set by the
Ministry of Energy and Water. Type your two meter readings, pick your amps, and see
what you should pay. If you type what the owner charged, it shows the difference, and
"How is this calculated?" shows every step with your own numbers so you can check it
against your printed bill. It is for metered subscriptions, and there is nothing to
download: it runs in the browser.

**Live:** https://mahmoud-tawil-28.github.io/generator-bill-checker/ (short link: https://tinyurl.com/genbillcheck)
The short link goes through TinyURL, which counts clicks; the full link does not.

CCE 395 Project 2, Team 8: Mahmoud Tawil and Mohammad Abed Al Rahman.

## How the bill is worked out

```
kWh used    = this month's reading - last month's reading
energy cost = kWh used x official price per kWh (rounded to the nearest lira)
fixed fee   = LL 385,000 for 5 A, LL 685,000 for 10 A, + LL 300,000 for each extra 5 A
bill        = fixed fee + energy cost
```

There are two official prices each month: the standard price (cities and areas below
700 m) and a higher price (villages above 700 m, or a city where the generator's
network runs more than 300 m). The full rules and acceptance criteria are in
[SPEC.md](SPEC.md).

## Run it on your computer

The page uses JavaScript modules, so it must be opened through a local web server,
not by double-clicking `index.html`.

```
python -m http.server 8000
```

Then open http://localhost:8000 in your browser.

## Run the tests

Needs Node.js 18 or newer. No packages to install.

```
npm test
```

There is one test per acceptance criterion in SPEC.md. Each test name starts with
its number, for example `A9: ...`.

## Update the prices every month

The Ministry publishes the new price near the end of each month.

1. Open `prices.js`.
2. Add the new month at the top of the list, with its standard price, higher price
   and where the numbers came from.
3. Run `npm test`, then commit.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page |
| `style.css` | How it looks |
| `app.js` | Connects the page to the calculations |
| `calc.js` | All the bill calculations, as plain functions |
| `prices.js` | The official prices for each month |
| `tests/` | One test per acceptance criterion |
| `SPEC.md` | Requirements R1-R9 and acceptance criteria A1-A25 |
| `CLAUDE.md` | Our project rules for Claude Code |
| `AI_USE.md` | How we used AI in this project |
| `.claude/agents/` | Our 3 Claude Code agents: architect, tester, reviewer |

## Privacy

Nothing you type is saved or sent anywhere. The page loads no outside scripts, fonts
or analytics.

The font is Atkinson Hyperlegible, by the Braille Institute, under the SIL Open Font
License (see `fonts/OFL-LICENSE.txt`).
