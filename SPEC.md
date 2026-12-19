# SPEC: Generator Bill Checker

Team 8: Mahmoud Tawil, Mohammad Abed Al Rahman · CCE 395 Project 2

## Problem

A metered generator bill in Lebanon is a fixed fee for the amps plus the kWh used
times the price per kWh that the Energy Ministry sets every month. The price is
higher in villages and above 700 m. Most families cannot easily check whether
their bill is right, and some owners do not charge the official price.

## User

The person in a household who pays a metered generator bill.

## Version 1 does

One page. The user types two meter readings, picks their amps and area, and sees
the bill they should pay at the official price. Optionally, they type what the
owner charged and see the difference.

## Version 1 does not

Reminders, bill history, more than one house, flat-rate (no meter)
subscriptions, accounts, Arabic. We add these only if real users ask.

## Official price rules

- kWh used = this month's reading - last month's reading
- Energy cost = kWh used x the official price per kWh for the month and area
- Area: "standard price" (cities and areas below 700 m) or "higher price"
  (villages above 700 m, or a city where the generator's network runs more
  than 300 m). The Ministry publishes one price for each, every month.
- Fixed fee: 5 A = LL 385,000; 10 A = LL 685,000; plus LL 300,000 for every
  extra 5 A above 10 A
- Bill = fixed fee + energy cost, rounded to the nearest lira

## Requirements and acceptance criteria

### R1. Work out the kWh used from two meter readings

- **A1.** Given last reading 1,250 and this reading 1,400, when the user
  presses Check, then the page shows 150 kWh used.
- **A2.** Given this reading (1,250) is lower than last reading (1,400), when
  the user presses Check, then the page shows "This month's reading can't be
  lower than last month's. Check that the two readings aren't swapped." and
  shows no bill.
- **A3.** Given either reading is empty or negative, when the user presses
  Check, then the page asks for a valid reading and shows no bill.

### R2. Work out the fixed fee from the amps

- **A4.** Given 5 A, then the fixed fee is LL 385,000.
- **A5.** Given 10 A, then the fixed fee is LL 685,000.
- **A6.** Given 20 A, then the fixed fee is LL 1,285,000.

### R3. Work out the energy cost from the official price

- **A7.** Given 150 kWh at the standard price of LL 48,241 per kWh, then the
  energy cost is LL 7,236,150.
- **A8.** Given 150 kWh at the higher price of LL 53,065 per kWh, then the
  energy cost is LL 7,959,750.

### R4. Show the bill the user should pay

- **A9.** Given 150 kWh, 5 A, standard price LL 48,241 per kWh, then the bill is
  LL 7,621,150. (This matches LBCI's worked example for August 2026.)
- **A10.** Given 150 kWh, 5 A, higher price LL 53,065 per kWh, then the bill is
  LL 8,344,750.
- **A11.** Given readings with decimals (1,250.4 and 1,400.9), then the kWh
  used is 150.5 and the bill is rounded to the nearest lira.

### R5. Fill in the latest official prices, and let the user change them

- **A12.** Given the page opens, then the price field shows the newest month in
  the prices file and its price for the chosen area.
- **A13.** Given the user switches from the standard price to the higher
  price, then the price field changes to that month's higher price.
- **A14.** Given the user types their own price, then the bill uses that price.
- **A21.** Given the user picks an older month from the list (for a bill that
  arrived late), then the price field shows that month's price for the chosen
  area.

### R6. Compare with what the owner charged (optional)

- **A15.** Given a bill of LL 7,621,150 and the owner charged LL 8,000,000,
  then the page says the user was charged LL 378,850 more than the official
  price.
- **A16.** Given the owner charged the same as the bill, or less, then the page
  says the bill is not above the official price.
- **A17.** Given the owner field is empty, then the page shows no comparison.

### R7. Easy to read on a phone and a laptop

- **A18.** Given a screen 320 px to 375 px wide, then every field, the Check
  button and the result are visible without scrolling sideways, including a
  large bill (30 A, 1,000 kWh at the higher price: LL 57,305,000).
- **A19.** Given any amount, then it is shown with thousands separators and
  "LL", for example LL 7,621,150.
- **A22.** Given a result is showing, when the user changes any field, then the
  old result is hidden until they press Check again.

### R8. Private

- **A20.** Given the user checks a bill, then nothing is saved or sent anywhere:
  no accounts, no forms sent, no analytics.

### R9. Explain the result (added 19 December 2026, from user feedback)

Of our 10 users outside the class, one asked for a clearer explanation of how the
bill is worked out and how to check it, one did not know how to pick their area,
4 pay a fixed amount for their amps, and one wrote "Don't have an app".

- **A23.** Given the LBCI example (readings 1,250 and 1,400, 5 A, LL 48,241),
  when the user opens "How is this calculated?", then it shows
  "1,400 − 1,250 = 150 kWh", "150 kWh × LL 48,241 = LL 7,236,150",
  "5 A = LL 385,000" and "LL 385,000 + LL 7,236,150 = LL 7,621,150".
- **A24.** Given the price per kWh is the chosen month's official price, then the
  explanation names the area, the month and where the price came from. Given the
  user typed a different price, then it says the bill uses the price they typed.
- **A25.** Given the page opens, then it says that it is for metered subscriptions,
  that there is nothing to download, and how to choose the area when unsure.

## Constraints

- Plain HTML, CSS and JavaScript. No frameworks, no build step.
- All calculations in one file of plain functions, so they can be tested
  without a browser.
- Official prices in one data file, updated by the team each month from the
  Ministry's announcement.
- Hosted free on GitHub Pages.

## Source

LBCI, "Lebanon generator bills spark questions: Breaking down the August cost
surge", September 2026.
