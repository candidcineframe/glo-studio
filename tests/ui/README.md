# Screen tests (made-up data only)
They serve this folder on the computer, block the live database and fill the app with made-up customers, then press the buttons like a person.
Needs Node, Google Chrome and `playwright-core` (`npm i playwright-core` in another folder, then set `PW` to its path). Run them from an empty folder, because they save pictures where they run:

    PW=/path/to/node_modules/playwright-core CHROME=/usr/bin/google-chrome node /path/to/repo/tests/ui/t2.js

| File | Checks |
|---|---|
| `gd.js` (`m` = phone) | GLO DIGITAL (old screens): sign-in, bill, every tab, store orders shown, switching between the companies |
| `t1.js` | Every Candid Cine Frame screen: sizes and small text |
| `t2.js`, `t3.js` | CCF: quotation, booking, bill, frames, lists, widgets, accounts, bank, documents; sign-in, logo, phone |

"FAIL" or "bad" above 0 means something broke. The reminder pop-ups of the app are closed by the test itself.
