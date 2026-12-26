# RULES: this app against Gopal's app playbook
The playbook itself (rules R1 to R43) is the owner's Google Doc "Gopal's app playbook (rules and starter kit)". Read it before any build. Only the owner locks or unlocks a rule. This file holds what differs in this project, and the result of the last check.

## Project rules
| # | Rule | Status | Decided |
|---|---|---|---|
| P1 | Languages are English and Tamil. **No Sinhala** (replaces that part of R21) | locked | Owner, 23 Dec 2026 |
| P2 | GLO DIGITAL and Candid Cine Frame branding never mix: own logo, own bills and papers. Inside the management app both use the same gold and black (owner's choice, 26 Dec 2026) | locked | Owner, Dec 2026 |
| P4 | Both companies keep the old screens until the owner says yes to the new look | locked | Owner, 23 Dec 2026 |
| P5 | **Palette and design first, then build**, for every screen and web page. The owner sees both before anything is built. **Few colours, and shades of the same ones for everything.** The page is white. **Both studios (default, owner, 26 Dec 2026): the app's first look, black, gold `#C99A3A` and cream on white; navy only on the two government tiles (passport, NIC); red `#B3261E` only for late or a problem. No amber, green, blue or pink.** The logos still show which company is open. The mild pairs below are the other choices in the Colours button. Light and mild shades, low saturation, no heavy dark tones; only the text is dark, contrast at least 4.5 to 1. The first colour does all the work: palest for boxes, light for labels and lines, mild for buttons, middle for chosen tabs. The second is only for late or a problem, and is never a green, so a late job never looks fine. The sets are chosen with the Colours button. GLO DIGITAL: gold and black (default); sage green `#B7CFC2` and dusty red `#985058`; mist blue `#BCCDD6` and terracotta `#94523F`; soft olive `#D0D2AE` and plum `#7C4A68`. Candid Cine Frame: gold and black (default); stone brown `#D6C9B6` and muted blue `#456477`; charcoal grey `#CBCBC6` and muted blue `#456477`; soft violet `#D2C8DE` and bronze `#7A5520`. Waiting = a plain outline and the words. Finished = a grey tick. The GLO letters keep their own yellow `#BE8927`. All shades are variables in `index.html`; no hex colours in a screen | open | Owner, 25 Dec 2026 |
| P7 | **Text placement.** No text touches or crosses a line, another text or the edge of its box; nothing is cut off; labels line up; even spacing. Wide tables become a list on phones (`class="stack"`), or scroll inside their own box (`.xlwrap`, `.scroll`), never the whole page. No letters under 11px. Check every screen at 390px and 1280px, with long names and big amounts, in English and Tamil | open | Owner, 25 Dec 2026 |
| P6 | **No tiny letters that are hard to read.** Logos by space: GLO alone by default (`glo-mark.svg`); GLO DIGITAL only with room, from about 55px tall (`glo-digital.svg`); the line "PHOTO, PRINT, FRAME" only in a few large places, from about 90px (`glo-wordmark.png`). CCF: always the full logo (`ccf-logo.png`: camera, handwritten ccf, name, line below), the same file as on www.candidcineframe.com, black on light and `ccf-logo-white.png` on dark, never slate or another colour. Only app and tab icons, and the Shoot layouts when the name is switched off, show the camera part alone (`ccf-camera.png`). Turned down by the owner or taken out: `ccf-mark.svg`, `ccf-side*.svg`, `ccf-logo-slate.png`, `glo-badge.png`, `glo-round.jpg`: do not use them. The letters GLO are GLO's own yellow `#BE8927` on every palette, light or dark; never in the CCF logo. Dark screens use the `-white` files, never a colour filter. Typed text is always "Candid Cine Frame", three words (web addresses, handles and hashtags stay joined) | open | Owner, 24 and 25 Dec 2026 |
| P3 | Design reference for Candid Cine Frame: "Studio maroon" (maroon, off-white, thin lines, serif titles), tokens in `win.css`. The owner approved the CCF design on 23 Dec 2026 | open | Owner, 23 Dec 2026 |

## Locked parts (R33)
Nobody changes these, human or AI, without the owner's yes in writing. Each one stands on something the owner decided; the owner may add or take off lines.

| Part | Where | Why |
|---|---|---|
| Salary, payslips, incentive, EPF and ETF, late and half-day rules | `pay-tools.js`, `hr-tools.js`, Settings → Salary rules | Agreed rates are fixed until the owner says otherwise (23 Dec 2026) |
| Roster and opening hours | `roster-tools.js`, `setup-roster.sql`, `dayHours()` | One change at a time, owner approves (15 Dec 2026) |
| Attendance: PIN clock-in, server time, owner-only corrections | `att-fix.js`, `setup-att-time.sql`, `staff_clock()` | Salary is counted from it |
| Sign-in, PINs and who may read what | `setup-pin.sql`, `setup-read-limits.sql`, `setup-private-pay.sql` | Security (23 Dec 2026) |
| Money records: lock on paid bills, record of changes | `money-log.js`, `setup-money-log.sql` | R3, R4, R8 |
| Couple, gallery and quotation links already sent to customers | `couple.html`, `gallery.html`, `quote.html` and their server functions | Sent links must keep working |
| Any change to the live database, and any delete of data | Supabase | Export or back up first |

## How this project differs from the playbook
| Rule | Here |
|---|---|
| R15 AI drafts only | The Inbox files a document first and the owner reviews it after, with OK or Recall (owner, 21 Dec 2026). Everywhere else AI only drafts |
| R16 Free first | The Inbox tries Claude first and falls back to the free reader; it never stops (owner, 21 Dec 2026) |
| R21 Languages | English and Tamil only, no Sinhala (owner, 23 and 25 Dec 2026). See P1 |
| R28 Private code | The GitHub repository stays public for now (owner, 25 Dec 2026). So no secret, PIN, client detail or bank number goes in any file |
| R30 Open functions | 43 functions can be called without signing in. They serve customers' links, the online store, the counter app and the watch, and each one checks its own code, PIN or key |

## Check of the new look (23 Dec 2026)
The new look is not live. This check applies to the branch `glo-new-look`.

Has = works this way in the new screens. Only the new screens were checked; the full check of the app was on 22 Dec 2026.

| Rules | Result |
|---|---|
| R1 R2 R5 R8 | Has. Lists, prices, logo and widgets are changed on the screen; discounts above the limit still wait for approval; "Remove" keeps old jobs as they were |
| R3 R4 | Has. Saves go through the same history as before; the owner gets a message when someone else adds a bill or expense, changes a price, sets a store price or takes a store payment |
| R6 R7 | Has. Tested by `g3.js` on the branch `glo-new-look`: each total and bar opens its lines, each line opens its record |
| R9 R10 | Has. Store orders, supplier bills and stock show where they come from and where they go |
| R11 R12 | Has. Money pages only for owner and accounts; companies stay separate with a switch for those who work in both |
| R15 R16 | Not changed |
| R17 R18 R20 | Has. Colours in one file, status always with a word, 44px buttons, 14px text or more on the new screens. A few older screens still have 12 to 13px text |
| R19 | Partly. Installs on the phone; offline still means "bills are kept on this device", the app itself needs internet to open |
| R21 | English and Tamil on GLO screens (P1). CCF screens are English, as before |
| R22 R37 | Has for Help topics. Partly: there is no picture manual |
| R24 R26 R27 R29 R30 | Not changed. No database change was made; test data is made up |
| R25 | Staff PINs: Has, not changed. **Missing for couples:** each couple's page PIN is still readable on the job record (`couple.pin`), because the app uses it to send the PIN again. Needs the owner |
| R28 | **Missing.** This repository is still public. Needs the owner |
| R31 to R36 | Has |
| R38 R39 | Pull request; tested with made-up data on computer and phone. The live check follows after the owner says yes to going live |
| R40 | Zip given with the pull request |
| R43 | Has for moving widgets: locked for staff until the owner sets "Staff can move widgets" to Yes. Themes are open to everyone |
