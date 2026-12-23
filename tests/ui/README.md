# Screen tests (made-up data only)
They serve this folder on the computer, block the live database and fill the app with made-up customers, then press the buttons like a person.
Needs Node, Google Chrome and `playwright-core` (`npm i playwright-core` in another folder, then set `PW` to its path). Run them from an empty folder, because they save pictures where they run:

    PW=/path/to/node_modules/playwright-core CHROME=/usr/bin/google-chrome node /path/to/repo/tests/ui/g2.js

| File | Checks |
|---|---|
| `g1.js` | Every GLO DIGITAL screen, computer and phone: sideways scroll, text under 14px, small buttons |
| `g2.js` (`m` = phone) | GLO: sign-in, bill, discount, advance, pay later, ready, hand over, frames, online store, chat, Tamil, prices, supplier bills, stock, day close, widgets, themes |
| `g3.js` (`m` = phone) | Every total and bar opens its lines, and every line has a button (playbook rule 6), GLO and CCF |
| `t1.js` | Every Candid Cine Frame screen: sizes and small text |
| `t2.js`, `t3.js` | CCF: quotation, booking, bill, frames, lists, widgets, accounts, bank, documents; sign-in, logo, phone |
| `t4.js`, `t5.js` (`m` = phone) | Several items in an order; changing widgets and lists |

"FAIL" or "bad" above 0 means something broke. The reminder pop-ups of the app are closed by the test itself.
