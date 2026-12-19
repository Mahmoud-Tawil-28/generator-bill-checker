# How we used AI

Team 8: Mahmoud Tawil and Mohammad Abed Al Rahman. AI use was expected in this
project. This file says what we used, for what, and what we checked ourselves.

## Tools

| Tool | What we used it for |
| --- | --- |
| Claude (claude.ai chat) | Choosing and sizing the idea, interview questions, the pitch, SPEC.md, first drafts of our 3 agent files, version 1 of the code and tests, README.md, CLAUDE.md, and the prompts we gave Claude Code |
| Claude Code, with our 3 agents in `.claude/agents/` | Running and mapping the tests (tester), reviewing the repo (reviewer), planning the fixes (architect), and making the fixes after the review |
| GitHub Copilot (GitHub website) | Suggested some commit messages |

## What Claude did, and when

- **3 Dec:** listed what it could and could not do for each milestone. Drafted the 3 agent files.
- **5-6 Dec:** suggested the generator bill idea and wrote the interview questions. We asked 4 real people (family and neighbours) ourselves. Claude wrote the pitch from our notes and made the 1-page pitch.pdf.
- **6 Dec:** at Mahmoud's request, Claude created this repository and committed `tester.md` from Mahmoud's browser. Mahmoud committed `architect.md` and Mohammad committed `reviewer.md` from their own accounts.
- **9 Dec:** Claude (chat) wrote SPEC.md and version 1: the page, calc.js, prices.js and 26 tests. It found the November 2026 prices in news reports of the Ministry's statement (MTV, IMLebanon, Al-Manar, 26 Nov 2026). At our request it used Mahmoud's browser to move `settings.json` into `.claude`, upload the version 1 files, fonts and `.gitignore`, and turn on GitHub Pages. Mohammad uploaded SPEC.md, CLAUDE.md, AI_USE.md and the tests.
- **9 Dec:** in Claude Code, our reviewer agent reviewed the whole repo, our architect agent planned the fixes, Claude Code made them (new criteria A21 and A22, page tests with a fake page, safe number input), and we committed and pushed them ourselves (commit f7c4cf0). Tests went from 26 to 40, all passing.
- **19 Dec:** we collected 10 answers from people outside the class on our feedback form. From the answers, Claude (chat) suggested three changes and we agreed: a "How is this calculated?" section (one user asked how the bill is worked out and how to check it), a hint for choosing the area (one user did not know how to pick their area), and a note that the page is for metered bills and needs no download (4 users pay fixed amps; one wrote "Don't have an app"). We agreed not to add Arabic yet, because 7 of 9 chose English. At our request, Claude (chat) wrote this change in its own workspace: requirement R9 with criteria A23-A25 in SPEC.md, the code, and 5 new tests (45 passing). It checked the page on 320 px and 390 px screens. We committed the change ourselves. The same day it used Mahmoud's browser to make the short link https://tinyurl.com/genbillcheck, add the site to Google Search Console and commit Google's verification file (f3297fb).
- **19 Dec:** in Claude Code, our reviewer agent reviewed the change and found 3 problems (the area hint sent some city users to the wrong price, a price with decimals gave a sum that did not add up, and the word "official" was wrong for a typed price), and Claude Code fixed them with a test for the decimal price (46 passing).

## Prompts we used in Claude Code

- Tester: "Use the tester agent to run npm test and report how many tests pass and fail. Then list every acceptance criterion in SPEC.md (A1 to A20) and say which ones have a test in tests/ and which ones have none. Do not change any files."
- Reviewer: "Use the reviewer agent to review every file in this repo, not only the git diff, against SPEC.md and CLAUDE.md. List each problem with the file, the line, and how serious it is. Do not change any files."
- Fixes: "Use the architect agent first to plan these fixes, then make them yourself, following CLAUDE.md. They come from our reviewer agent's report. Do not commit or push." followed by the 10 numbered fixes.
- Second review: "Use the reviewer agent to review the current git diff against SPEC.md and CLAUDE.md. Do not change any files."
- Follow-up: "Show me the reviewer's MEDIUM 2 word for word. Then fix it with the smallest change..."

## Agent log

| Agent | Best moment | Worst moment |
| --- | --- | --- |
| tester | Ran the whole suite (26 of 26 passing) and mapped every criterion A1-A20 to its test; after the fixes it confirmed 39, then 40, passing. | Its first run came before the app files were uploaded, so every test failed. It also said the edge-case tests came from "the Architect's edge cases", though the architect had not run yet. |
| reviewer | Found a real bug: after pressing Check, changing the area, month or price left the old bill on screen. It also found that a big total could push the page sideways on a phone, and on the second review that "1400,5" was read as 14005, a reading ten times too large. | It rated the ten-times-too-large bug only MEDIUM and still said "OK to commit"; the main session disagreed and we fixed it first. Its first report also stopped halfway, at a heading with nothing under it. |
| architect | Turned the 10 fixes into ordered steps, and planned how to test app.js on a small fake page with no npm packages. | Its plan for the 10 fixes did not catch that "1400,5" would be read as 14005; the reviewer found that on the second review. |

## What we checked ourselves

- The pitch PDF first came out as 3 pages; we asked for a 1-page version.
- We checked the November 2026 prices (50,382 and 55,420 LL per kWh) against the Ministry's statement as reported by MTV Lebanon.
- We refused to commit until the reviewer's "ten times too large" problem was fixed.
- We tested the live site on our phones: the LBCI example, hiding the old result, and a 30 A bill.
