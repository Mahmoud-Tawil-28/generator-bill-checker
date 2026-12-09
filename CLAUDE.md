# Project rules for Claude Code

Generator Bill Checker: one page that tells a family what their generator bill should
be at the official price. Read SPEC.md before any change. Every change must serve a
requirement (R1-R8) or an acceptance criterion (A1-A20) in SPEC.md.

## Stack

- Plain HTML, CSS and JavaScript modules. No frameworks, no build step, no npm packages.
- Hosted on GitHub Pages from the `main` branch, root folder.

## Where things go

- `calc.js`: every calculation, as plain functions. No DOM code here.
- `prices.js`: the official prices for each month, and helpers to read them.
- `app.js`: DOM code only. It calls calc.js and prices.js and never does maths itself.
- `index.html`, `style.css`: the page.
- `tests/*.test.js`: tests, run by Node's built-in test runner.

## Commands

- Run the tests: `npm test`
- Preview the page: `python -m http.server 8000`, then open http://localhost:8000

## Rules

- Each acceptance criterion has a test whose name starts with its number, like `A9: ...`.
  A new criterion gets a new test. Never delete or weaken a test to make it pass.
- Money is in Lebanese lira, as whole numbers. Round only the energy cost, to the
  nearest lira. Show amounts with `formatLL` ("LL 7,621,150").
- Add a month to prices.js only from the Ministry of Energy and Water's announcement,
  and write where the numbers came from in `source`.
- Privacy: no network requests, no localStorage or cookies, no analytics, nothing
  loaded from other websites.
- The page must work on a 375 px wide phone without sideways scrolling.
- Interface text is English, in plain sentence case. Error messages say what is wrong
  and how to fix it.

## How we work

For each feature: the architect agent plans it, Claude Code builds it, the tester agent
writes and runs the tests, and the reviewer agent checks the diff. Then a team member
reviews and commits.

- Never commit or push. Team members commit their own work.
- Do not add attribution lines to commit messages (see .claude/settings.json).
