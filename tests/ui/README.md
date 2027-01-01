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
| `staff-calls.js` | Voice calls: several made-up phones, the real server rules in a throwaway Postgres 16, a real line with a made-up microphone: answer, decline, missed, busy, mute, a new way in the middle, companies apart, no microphone, Tamil |
| `menu.js` (`WHO=own-gd`, `own-ccf`, `acc-gd`, `ctr-gd`, `ph-gd`, `cam-ccf`, `arrange` or `off` = one part) | Short menu: every page of the old menu is reached, Money groups, staff stock buttons, Arrange, old menu, English and Tamil |
| `icons.js` (`m` = phone) | Line icons on every tab of both companies, no emojis left, typed text unchanged; Candid Cine Frame Home: quick buttons, Weather and Messages widgets, + Add widget |
| `pictures.js` (`W=390x844` = one size, `SHOT=folder/` = pictures) | Pictures tab of the Counter: normal counter unchanged, choosing, typed prices, bill, countries, frames, every item can be reached, Tamil |
| `ipad-talk.js` (`1024x1366` = a size) | Claude talking with the customer in the test copy: a made-up Claude and microphone, a customer who changes their mind, paying only after the read back, no answer, typing. What is sent and let through: `node tests/ipad-talk.mjs` |
| `ipad-teach.js` (`WIDTH=390` = phone) | Teach Claude: a rule is checked, saved, changed, switched off, removed, and reaches Claude; only the owner |
| `ipad-talk-voice.js` | Microsoft's ears and voice: real sound from a pretend microphone, five questions without a touch, noise, silence, Microsoft away |
| `ipad-talk-live.js` | The same the way it is live: the owner's switch, the server rules, the day's money, English only. The server rules alone: `node tests/ipad-talk-server.mjs` |
| `counter-ipad.js` (`W=1180x820` = one size, `SHOT=folder/` = pictures) | Pictures tab on a computer or tablet, which is the iPad's own page: same buttons, typed prices, Cash and Card open the bill, back, full screen, Tamil |
| `plan-visits.js` (`m` = phone, `DEMO=` folder made by `tests/plan-demo/build.js`) | Price page visits: links per customer, counting after 5 seconds, refusing, removed link, switched off, nothing left after signing out |
| `booking.js` (`m` = phone, `DEMO=` folder made by `tests/booking-demo/build.js`) | A wedding booking from both sides: busy day, free day, package, confirm with a price, slip, payment, receipt, PIN, planner. The made-up server against the real SQL: `node tests/booking-demo.mjs <ccf-client-portal> <offer file>` |
| `duty.js` | Hand Over Counter: switched off nothing shows; give, bill, customer alerts, take back, ends at lunch |
| `ipad.js` (`PART=round`, `staff`, `away`, `sizes`, `forms`, `gift`, `page` or `page2` (the customer's own page) = one part, `SHOT=folder/` = pictures) | Customer iPad against `fake-ipad.js`: off by default, code, a whole order to the bill, every staff button, customer walks away, no internet, own window, frames, four sizes in three languages. The database part: `sh tests/ipad.sh` |
| `album.js` (`WIDTH=390` = phone) | GLO album gallery: switched off nothing shows; bill, Google Drive folder, photos, customer chooses (page like the CCF gallery, EN/TA), pages, changes, new price, accept, print |
| `album-page.js` (`WIDTH=390` = phone) | `glo-album.html` by itself against a pretend server: the link alone opens it, hearts and sending are saved, wrong link, no internet |
| `plain-gallery.js` (`SHOT=folder/` = pictures) | Album page without our name: no name anywhere, share, corrections, wrong link, phone and computer; the switch in Gallery settings never gives our own link |
| `chat.js` (`1` to `9` = one part) | Staff chat: list, filters, search, sending, seen by, delete, voice, side panel, pop-ups, hidden page, counter alerts, phone, screen sizes, files and stories from the staff link, dark, Tamil, companies kept apart. `chat-data.js` = its made-up messages |
| `whatsapp-bill.js` (`m` = phone, `d` = computer, then part 1 to 4 to run them side by side) | The bill sent by itself: sending, sent, reached, no WhatsApp, landline, internet gone, switched off, owner's ticks and bank boxes, online order, Tamil |
| `whatsapp.js` (`m` = phone) | Customers on WhatsApp against `fake-wa.js`: list, photo, sending, not sent, no internet, who answers, after 24 hours, alert, Tamil, who may see them |
| `couples.js` (`m` = phone) | Couples' messages: number in the menu, pop-up, Later, tab, answering, button on the job, lost internet, Switch user, who may see them |
| `switch.js` | Switch user: no private message stays on the sign-in page; it stays unread for its reader |
| `orders.js` (`m` = phone) | Orders to suppliers, supplier bill check, bill photo, To check list, both switches |
| `stock.js` (`m` = phone) | New way of keeping stock on the made-up shop of `../stock-demo`: where a frame is from, links, purchases, blind count by border with reasons, history, switched off = as before |
| `google.js` (`m` = phone) | Email page, Google Drive, Letters and sheets with only the PIN, against `fake-google.js`: a made-up Google with the server's real rules (`core.js`) in front; owner, Prakash, Anusha, counter and a crew member each see only theirs; a request to the real Google fails the test |
| `album-desk.js <built test copy>` (`m` = phone) | Album making orders, customer page and GLO Books together, on the copy made by `tests/album-demo/build.js` |
| `swipe-reply.js` (`phone` or `books` = one part) | Swipe a message to answer it, with real touch movements: staff phones and GLO Books, both companies, no signal, Tamil, small phone; the arrow on a computer |
| `app-chat.js` | App improvements, the one chat both companies share: on the phones and in GLO Books, English and Tamil, no pop-up, not counted for the owner, gone when switched off |
| `photo-up.js` (`m` = phone, `ta` = Tamil, `PART=look SHOT=folder/` = pictures only) | Photo uploads on a job against `fake-google.js` and `fake-gallery.js`: off by default, rights, choose, cut line, broken photo, another person signs in, check, Confirm, nothing to the customer before, take back, settings, Home |
| `log.js` (`m` = phone) | Activity log: details, search, a day, and why a list is empty. The database part: `sh tests/log-owner.sh` |
| `gallery-fill.js` | The real `GAL.fill` and `GAL.takeOut` against a made-up store: sizes, order, no doubles, bad line, a chosen or closed gallery is left alone |
| `../office-link.mjs` | The server's rules alone, in Node: `node tests/office-link.mjs`. The database part: `sh tests/office-google.sh` |
| `office.js` (`m` = phone) | Office, Scan and PDF: made-up files in `files/`; the saved PDF is read by poppler (`pdftotext`, `pdfinfo`, `pdftoppm`) and compared with the screen |
| `money.js` (`m` = phone) | Paid bills locked, ask and unlock, take a payment back, Changes page with Put back, every total opens its lines and the sum matches, new settings |
| `sums.js` | Salary of the new plan and stock left, worked out by hand and compared with the app |
| `loading.js` (needs `SB`) | How the lists load: each once, four at a time, settings first, tried again after a failure, chat photos only when on the screen, changes and another sign-in during a slow load |
| `embed.js` (needs `SB`, see its first lines) | Counter, Jobs, Orders and Chat inside the GLO Photo app: whose screen, access tokens, hidden menu, normal browser unchanged |

"FAIL" or "bad" above 0 means something broke. The reminder pop-ups of the app are closed by the test itself.
| `films.js` (`ONLY=390` = one size, `FILMS=folder` = sample films made before, `SHOT=folder/`) | The couple's films in the test copy: events, timeline, chapters, changes, song test in step, 4K, send, download, family link, couple's page and back. Needs ffmpeg |
| `films-admin.js` (`W=390` = phone, `SHOT=folder/`) | Films in the studio's gallery window against a made-up store, and the Final Cut Pro file: every marker on the frame worked out by hand |
| `one-look.js` | Pages customers open, against `tests/one-look-demo`: same colours, letters and logo on the couple's page, gallery and vendor's page, the way there and back, Film and Album tabs, GLO's gallery only GLO, four sizes |
| `album-choice.js` | Our album choice, against `tests/choice-demo`: marked photos, take out, put back, add, album pages that follow, send, every change in GLO Books, a link that only looks, a gallery without our choice; three sizes |
