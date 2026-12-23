# RULES: this app against Gopal's app playbook
The playbook itself (rules R1 to R43) is the owner's Google Doc "Gopal's app playbook (rules and starter kit)". Read it before any build. Only the owner locks or unlocks a rule. This file holds what differs in this project, and the result of the last check.

## Project rules
| # | Rule | Status | Decided |
|---|---|---|---|
| P1 | Languages are English and Tamil. **No Sinhala** (replaces that part of R21) | locked | Owner, 23 Dec 2026 |
| P2 | GLO DIGITAL and Candid Cine Frame branding never mix: own logo, own theme, own bills | locked | Owner, Dec 2026 |
| P4 | GLO DIGITAL keeps its old screens; the new look is for Candid Cine Frame only | locked | Owner, 23 Dec 2026 |
| P3 | Design reference for Candid Cine Frame: "Studio maroon" (maroon, off-white, thin lines, serif titles), tokens in `win.css`. The owner approved the CCF design on 23 Dec 2026 | open | Owner, 23 Dec 2026 |

## Check of the new look (23 Dec 2026)
The check was made while both companies had the new look. It now applies to Candid Cine Frame only.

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
