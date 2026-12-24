# Screen tests (made-up data only)
They serve this folder on the computer, block the live database and fill the app with made-up customers, then press the buttons like a person.
Needs Node, Google Chrome and `playwright-core` (`npm i playwright-core` in another folder, then set `PW` to its path). Run them from an empty folder, because they save pictures where they run:

    PW=/path/to/node_modules/playwright-core CHROME=/usr/bin/google-chrome node /path/to/repo/tests/ui/gd.js

| File | Checks |
|---|---|
| `gd.js` (`m` = phone) | GLO DIGITAL (old screens): sign-in, bill, every tab, store orders shown, switching between the companies |
| `ccf.js` (`m` = phone) | Candid Cine Frame: every tab, open a job |
| `dash.js`, `t4.js` (`m` = phone) | Owner Home of Candid Cine Frame: order, items, bill, jobs, frames, accounts, lists, Arrange |
| `links.js` (`m` = phone) | Job window: owner removes a wrong email, order book entry or file and puts it back; accounts has no Remove; Google Drive folder for the gallery |
| `fold.js` (`m` = phone) | The same Home: widgets open and close, the short lines, remembered on the device; GLO dashboard has none |
| `staff-link.js` | Staff link: a whole round between staff and the owner, codes, no signal, Shoot mode, chat tools, stories, ideas, cleaning, information, clock, own first screen, English and Tamil, five screen sizes. `PART=more` (or round, home, shoot, 360, 390, 320, 1280, 844) runs one part |
| `staff-alert.js` | Alerts of the staff link with the real page and service worker (turning on, an alert, the tap on it), and the Phone code button |
| `icons.js` (`m` = phone) | Line icons on every tab of both companies, no emojis left, typed text unchanged; Candid Cine Frame Home: quick buttons, Weather and Messages widgets, + Add widget |
| `duty.js` | Hand Over Counter: switched off nothing shows; give, bill, customer alerts, take back, ends at lunch |
| `embed.js` (needs `SB`, see its first lines) | Counter, Jobs, Orders and Chat inside the GLO Photo app: whose screen, access tokens, hidden menu, normal browser unchanged |

"FAIL" or "bad" above 0 means something broke. The reminder pop-ups of the app are closed by the test itself.
