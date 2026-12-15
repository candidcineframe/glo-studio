# HANDOVER — read this first (any AI tool or developer)

Owner: G. Vasanthagopal (Vasanth), Director. Last updated: 15 Dec 2026.
This file lets Claude, Antigravity, ChatGPT/Codex or a human developer pick up the work without asking. Keep it current.

## Rules for whoever works on this project
1. Read this file and the last entries of `CHANGELOG.md` before changing anything.
2. Before a big change, make a backup branch (see "Backups"). Never force-push, and never delete backup branches.
3. After every change: bump the `?v=` of each changed script in `index.html`, then run `./bump.sh` (sets the build stamp, so open apps show "New version available").
4. Add one dated line to `CHANGELOG.md`: date, tool used (Claude / Antigravity / ChatGPT / human), what changed, why.
5. Never put passwords, the Supabase secret/service_role key or bank details in any file. This repo is public.
6. Keep GLO DIGITAL and Candid Cine Frame separate: staff, salary, messages and notices of one company never show to the other.
7. Salary, payroll and HR rules: discuss with the owner and get his approval before changing code.
8. Owner reads English (no Tamil for him); staff screens are English/Tamil. Done = green, so state is obvious at a glance.
9. **Check who is at work before messaging staff** (owner rule, 14 Dec 2026). Before any AI tool or automation sends a staff member a message or task, check today's clock-ins (`co/gd/att`) and the month's roster (`co/gd/roster/YYYY-MM`, `leave` + `leaveNotes`). Staff can only open the app on studio devices, so an app message to someone who is off is never seen that day. If the right person is off or not clocked in, don't send it to them; give the work to someone on duty who covers it, and tell the owner.
10. **Morning attendance report to the owner** (owner rule, 14 Dec 2026). Every morning, check who has not clocked in or is late, and tell the owner (in English): name, on the roster or not, any leave note. Anyone absent and not on the approved roster is marked in `leaveNotes` as *not approved leave* until the owner decides. Asking a staff member about an absence is an HR matter: only with the owner's approval (rule 7).

11. **Keep every finding in the app, not only in chat** (owner rule, 14 Dec 2026). When any tool checks something (bank statements against bills, stock, attendance, supplier deliveries), write the result into the app record itself: on bills use `note` + `bankCheck` (what was checked, which statement period, result). Before asking the owner for documents, look in the app first. Bank statements are checked up to about 7 Dec 2026; newer ones still to come.

12. **Files the owner sends** (bills, statements, photos, receipts): save a copy in Google Drive (bills folder id `1PjEKIdXyQBtKlzN68Jb55Ax1XVadXsE3`, vasanth@candidcineframe.com) with a clear name (what, date, amount), and attach the Drive link to the app record (`files:[{ref:'https://drive…',name,type}]`), so the original can be opened or downloaded from the app. They all appear in Money → 📁 All documents. Bank statements: add a `bankstmts` record (Money → Bank → 🏦 Bank statements: company, bank, last 4 digits only, period, lines loaded, what was checked) and load the lines into Bank. Never write full account numbers in this repo.

13. **Need a document from the owner?** Add it to `ownerdocs` (shows on his Dashboard as "📄 Documents to send" until he taps Done → green), not only in chat.

14. **Roster: one change at a time, owner approves** (owner rules, 15 Dec 2026). Change `co/gd/roster/*` ONLY with the Supabase functions `roster_change(month, staff id, day, on true/false, note)` and `roster_flag(month, approved, by)` (`setup-roster.sql`). Any other save to a roster doc (whole-doc upsert, `update docs set data=…`, old app versions, old offline queues) is ignored by the trigger `docs_roster_guard` and logged as "blocked roster overwrite" in `activity_log`. Rules in the app (`roster-tools.js`): a month is *set* once approved or once it has started (December's roster is made at the end of November); after that every leave change except the owner's becomes a request in `leavereq` that he approves or turns down (Team → Roster and his Dashboard). Two staff with the same Role (section) can't be off on the same day: such a tap is blocked and sent to him as a request; he can still give it. Only the owner approves or unlocks a month. Every request or save error is told to the owner. Holidays: `co/gd/holidays/YYYY-MM` = {days:{date:name}, types:{date:['poya','public','bank','mercantile']}, src}. Sri Lanka's gazetted list for 2026 and 2027 is loaded from `data/holidays-lk.json`; **each year**, once the next year's holiday gazette is out (usually mid-year; check again in November), add that year to the file from the gazette plus a second source and upsert its months, set by the owner with "+ holiday" on a roster day; a holiday is for all GLO staff but the studio stays open, so staff take turns and each turn off is a normal leave request. Rule 10's "not approved leave" mark is a leave entry, so add it only through `roster_change` and only with the owner's yes.

## What this is
Two apps in one repo, plain HTML/CSS/JavaScript, no build step.

| App | Address | Who uses it |
|---|---|---|
| **GLO Studio** (root `index.html`) | https://candidcineframe.github.io/glo-studio/ | Counter, staff, accountant, owner. Billing, orders, stock, staff, roster, payroll, chat, plus the Candid Cine Frame (CCF) section: quotations, jobs, drives, commissions, Austriya ledger |
| **CCF Shoot** (`shoot/`) | https://candidcineframe.github.io/glo-studio/shoot/ | CCF crew on shoot day: job details, ritual timetable, gear and memory-card logs, chat. Moved here from a Claude artifact on 11 Dec 2026 |

## Where things live
- **Hosting:** GitHub Pages from `main` / root. Push to `main` = live in about a minute.
- **Database, sign-in, files:** Supabase project `glo-studio` (ref `ajwmbvwpyaojattengty`, Singapore).
  - Almost all data is JSON in table `docs`, keyed by `path` (e.g. `co/ccf/cfg/settings`, `co/ccf/jobs/<id>`, `co/ccf/shoot/<collection>/<id>`).
  - Other tables: `forms`, `gallery`, `gallery_item`, `gallery_note`, `gallery_pick`, `plan_feed`, `activity_log`, `restricted_users`.
  - The `setup*.sql` files are the schema and security rules, in the order they were added.
- **Config:** `config.js` holds the Supabase URL and the public (publishable) key only. Safe to be public.
- **Secrets:** Supabase dashboard password, owner sign-in and staff PINs are kept by the owner, not in this repo.
- **CCF packages and prices:** stored live in GLO Studio, CCF → Settings → Packages (`co/ccf/cfg/settings`). Old-price packages (e.g. "Platinum (2024–25 price)") stay for old orders but must not be shown to new clients.

## Main files
| File | What it does |
|---|---|
| `index.html` | Page shell, styles, script list with `?v=` versions, `APP_BUILD` stamp |
| `app.js` | GLO DIGITAL: counter, orders, money, stock, team, settings, sign-in |
| `ccf.js` | Candid Cine Frame section inside GLO Studio |
| `dash.js` | Owner dashboard widgets for both companies (`window.DASH`): arrange, add, remove, resize, drag; "Needs you" widget |
| `pay-tools.js`, `hr-tools.js` | Salary, payslips, letters (owner approval needed for changes) |
| `roster-tools.js` + `setup-roster.sql` | Roster saving (one person + one day per save, server-side), set-month lock, same-section rule, leave requests (`leavereq`) for the owner. See rule 14 |
| `studio-tools.js`, `share-tools.js`, `plan.js`, `ideas.js`, `help.js` | Extra screens: tasks, sharing, daily plan, idea board, in-app help |
| `gallery.html`, `gallery-admin.js` | Client photo-selection and album-preview gallery |
| `form.html`, `feedback.html`, `vendor.html`, `card.html`, `catalogue.html`, `frames.html`, `reset.html` | Small public pages (customer forms, feedback, vendor timings, password reset) |
| `quote.html` | **CCF client link**: public packages + instant quote + WhatsApp. Reads `ccf_public_offer()` (see `setup-client-link.sql`), which returns only packages with `web` not false plus `settings.web` (extras, films, galleries, reviews) |
| `couple.html` | **Private couple page** (after booking): `couple.html?c=CODE` + 6-digit PIN. Reads/writes only via `couple_open` / `couple_save` (see `setup-couple.sql`). Link made from the CCF job in GLO Studio (`job.couple = {code, pin, hideMoney}`). Photos: each gallery sub-folder (one per event, e.g. `01 Muhurtham Kaal`) shows as its own row and opens `gallery.html?g=ID&sec=FOLDER` |
| `setup-couple.sql` | Couple tables and PIN-checked functions (applied 12 Dec 2026); 5 wrong PINs lock 15 min |
| `setup-watch.sql` | Apple Watch (Shortcuts) for CCF Shoot: `shoot_tap(token, 'next'|'done'|'status')` called by POST `/rest/v1/rpc/shoot_tap?apikey=…` with JSON {p_token, p_action}; keys per crew in `watch_tokens` |
| `setup-client-link.sql` | The public read function for `quote.html` (already applied 12 Dec 2026) |
| `shoot/index.html` | CCF Shoot app (large single file). Live day: `liveSched(o, day)` near `const sched=`; schedule step fields `day, dur, lock, prio ('keep'|''|'flex'), min, venue, at, done, doneAt`. iPhone look = the CSS block marked "iPhone look" at the end of the first <style> |
| `shoot/sb-shim.js` | Makes CCF Shoot save to Supabase instead of the old Claude artifact database |
| `shoot/chat.js` | CCF Shoot team chat |
| `data/*.json` | Starter and import data |
| `README.md` | Owner's setup guide and version history |

## How to work on it
- Test locally: `python3 -m http.server` in this folder, open `http://localhost:8000/`.
- Deploy: commit and push to `main` (after rule 3 above).
- Undo a bad release: see "Backups".

## Backups (old versions)
- Every safe point is a git **branch** named `backup-YYYY-MM-DD[-note]` (branches, not tags, so every tool can push them). List them: `git ls-remote origin 'backup-*'`, or on GitHub open Branches.
- Make one before a big change: `git push origin HEAD:refs/heads/backup-2026-12-12-before-x`.
- Never commit to or delete a backup branch.
- Roll back the live site to a backup: `git checkout -b restore backup-…`, check it, then merge it into `main` (or ask the owner first).
- Database: Supabase → Database → Backups. Before changing data or security rules, export the affected `docs` rows first.

## Current state (12 Dec 2026)
- GLO Studio live and in daily staff use since end of Nov 2026; build stamp in `version.json`.
- CCF Shoot just moved to GitHub + Supabase (staff sign in with GLO Studio PIN).
- Feature freeze for staff to settle in was agreed in early Dec; check with the owner before large new features.
- **Stock use per item ("recipes")** live in data, not code: `co/gd/cfg/items` → each item's `recipe` = list of `{m: stock item id, q: qty}` (Settings → Price list → "Uses stock"). At billing each bill line copies it into `line.use`, and stock on hand = last count + purchases − wastage − sum of `line.use` on bills after the count. So a recipe change only affects new bills; old bills keep what they stored.
  - 12 Dec 2026: Passport online acknowledgement (`i004`) uses 1 × Envelope long (`mmx68vueb13b0p`), the free envelope given with it. Old `co/gd/cfg/items` saved first in `docs` at `backup/2026-12-12-passport-envelope/co/gd/cfg/items`.
  - 12 Dec 2026 (owner's choice): the billed Envelope item (`i100`, added with every NIC acknowledgement) also uses Envelope long, not the plain Envelope (`m66`). Backup at `backup/2026-12-12-nic-envelope/co/gd/cfg/items`.
  - Found 12 Dec 2026: on 8 Dec ~20:27 Colombo time all 111 items lost their recipes (items, staff, suppliers and settings saved together from the owner's Mac, which looks like Settings → Restore from file with an older backup). Since then no bill takes anything off stock. Fixed 12 Dec 2026 with the owner's yes: stock use put back on 99 items (49 from each item's last bill up to GD-0353, 50 never-billed items set by size the way `makeStock()` does it; 12 design/service items correctly use no stock). Items list before the fix saved in `docs` at `backup/2026-12-12-stock-use/co/gd/cfg/items`. Bills from 9 Dec to 12 Dec (GD-0354 onwards, up to the fix) still took nothing off stock; they were left as they are. If a restore from file is used again, check recipes afterwards.

- **Stock in / deliveries** (15 Dec 2026): until 15 Dec not one stock-in (move type `buy`) had ever been saved, so stock only went down (bills, wastage, opened ink) and up only through counts. Now staff record every delivery with **📦 Stock arrived** (`rcvModal()` in app.js; Jobs page for all GLO sections, Counter tools → Stock in, Stock → Stock levels / Stock in). It saves `moves/<id>` `{type:'rcv', lines:[{mat,qty}], sup, files, note, by, ts}` plus one `{type:'buy', mat, qty, cost, sup, rcv:<id>}` per line. `stockOf()` counts the `buy` lines; the `rcv` parent is only the record (ignored by stockOf and the export). `billReview()` treats `buy` lines with `rcv` (same item, same month, same or no supplier) as already in stock and leaves "Add to stock" unticked. `inkModal()` asks `inkNoSpare()` first when the app shows 0 spare. Done = green throughout. Bills: `stockAsk(eid,rec)` runs after a new `billForm()` save and after `settleModal()` (cash out closed) when the company is GLO and the category matches `STOCK_CAT` (frame/paper/ink/stationery); Yes opens `rcvModal(null,{sup,exp,files})`, and the `rcv` and `buy` moves carry `exp:<expense id>`. It never asks twice for the same expense.
- **Merged and outside papers** (15 Dec 2026): `MAT_SAME={m4:'m5',m9:'m10'}` (6×10 cut from 8×10, 12×12 from 12×15; a material can also carry `same:<id>`). `matTo(id)` gives the paper that holds the stock; `stockOf()` sums moves and bill use of every id that maps to it, but only the target's own counts set the base. `matOut(m)` = `m.out` or Photo paper with both sides ≥16 in (printed outside, costed from the vendor bill, never stock). `stockMats()` = materials minus merged and outside ones; every stock list uses it. `recipeOf()` maps and filters, so old recipes still work. Dashboard widget `cost` (`costToSet()`) lists stock items with no cost. Offline queue: entries carry `q` (time queued); `flushQ()` drops a `/cfg/` entry when `Store.newer(path,q)` (server changed later) and on load drops `/cfg/` entries with no `q`. Root cause on 8 Dec and 15 Dec: a device replayed an old whole price list from its offline queue and wiped every item's `recipe`.

- **Day close and opening cash carry-over** (15 Dec 2026): `dayCloseModal()` splits the counted cash into to bank (`toBank`), owner took (`ownerTake`) and left in the drawer (`left`), and writes linked `cash/closedep~DATE` (deposit) and `cash/closetake~DATE` (owner_take) records with `fromClose:true`, 1 s after the close `ts` (the close keeps its first `ts` when edited, so earlier records stay before/after it). `leftOf(close)` = counted − deposits/owner takes after the close; `carryOf(d)` = what the latest close before `d` (within 10 days) left; old closes with no split and nothing recorded after them give null (old manual entry). `openCashAsk()` / counter box ask staff to confirm the carried amount (✓ Yes) or type the real one; `saveOpening()` stores `carried, carriedFrom, diff, ok` on `cash/float~DATE` and messages the owner on a difference. `openCheck()` / `openTag()` show ✓ / ⚠ next to Opening cash in Money → Day close, the close window and the day report.

- **Promised delivery dates** (12 Dec 2026): CCF job fields `vpromise` / `apromise` override `videoDue()` / `albumDue()`; `promises()` + `promiseCard()` in `ccf.js` drive the ⏰ card on Home and Jobs; `flags()` adds due-soon/late pills (before the imported-job early return). **15 Dec:** the 12 Dec change called `promiseCard()` but never added it, so CCF Home and Jobs crashed for the owner and Anusha (14–15 Dec). Rebuilt 15 Dec. Still missing: the button in the job window to set the promised date (j720 and j699 have dates saved in data).

- **Owner dashboard as widgets** (15 Dec 2026, owner's request): `dash.js` (`window.DASH`). Only the owner sees widgets; Anusha and staff get the same screens as before. GLO DIGITAL = Dashboard tab (`dashDefs()` in app.js, pieces `dToday`, `dMonth`, `dTeam` …); Candid Cine Frame = CCF Home (`dashDefs()` in ccf.js, pieces `hHero`, `hEvents`, `hTeam` …). Each company keeps its own layout: `co/gd/cfg/dash` and `co/ccf/cfg/dash` = `{list:[{id,w,h}]}` (w = 1–4 columns, h = a/s/m/l). Tap **Arrange** → ⠿ drag or ◀ ▶ to move, − ＋ width, ↕ height, ✕ remove, ＋ Add widget, Reset (tap twice). To add a new widget: add an entry `{t,icon,desc,w,on,bare,html}` to that company's `dashDefs()` (`on:false` = off until the owner adds it). A new widget shows by itself only until the owner saves a layout; after that he adds it with ＋ Add widget.
  - **Needs you** widget (`DASH.needsHtml(co,items)`): the company's own checks (GLO: discount approvals, refunds, stock counts, payments waiting for counter OK, unsynced changes; CCF: jobs with steps/payments to confirm) + **staff who were blocked** + **app errors** (both from `activity_log`, last 3 days; each block or error is its own row) + the owner queue.
  - **Standing app rule (owner, 15 Dec 2026): everything on the Dashboard is interactive.** Every box, count, tile and row opens its full detail when tapped and lets him act right there (approve/decline, reply, open the bill or screen, clear one by one, clear a group, mark all clear, undo). Nothing may vanish on a tap, and a done/cleared state shows green. Build every new widget this way.
  - GLO boxes (app.js `dbModal`, clicks on `[data-db]`): Best sellers keeps its bar graph (top 8, each bar opens that item's bills), then "See all N items" (every item this month, qty, bills, amount), then a "By section" bar graph by price list group (`groups()`; `ack` = Passport & NIC online acknowledgements; items not in the price list = 'Not in price list'); a section bar opens that section's items as bars. Today's sales opens today's bills; Customers still owe opens the bills with a balance; Money in, We owe suppliers, Running expenses, cash outs, owner cash and low stock go to their screens; Sales opens the full item list; Discounts & free items opens each bill; Team now opens the person (today's clock times, Message, Attendance, Roster).
  - Staff messages in Needs you (GLO only, dash.js `msgSection`): staff messages to Vasanth from the last 2 days stay listed until cleared (the chat pop-up's Seen no longer makes them disappear from the Dashboard). Each shows "waiting for you" (amber) or "you replied" (green); tap opens the message with the chat around it and photos, a Reply box that sends into their GLO Studio chat, Open chat, Clear ✓/Undo; per person "Clear all N". Only unreplied ones count in "N waiting". Tapping a message in the chat pop-up opens the same view. Clear marks: `co/gd/needsclr/m<msg id>`. ccf.js now exports `CCF.pname`, `CCF.markRead`, `CCF.lastReadOf`, `CCF.openChat`.
  - Group clear: entries with the same person and the same text (ignoring "ReferenceError:" and the file name) are a group; "Clear all N like this ✓" and "Undo all N like this".
  - Every block and error is tappable (15 Dec, owner request): tapping "N waiting" or a section title opens the full list (tabs: All waiting, Staff stopped, App errors, Cleared); tapping a row opens it in full: who, when, device, the whole text, what it means in plain words, what that person did 10 minutes either side (from `activity_log`), and buttons: Message <staff> (opens their GLO Studio chat with the matter written in the box, not sent), Open bill GD-xxxx (when the text or the nearby activity names one), Open Candid Cine Frame (ccf.js errors), Copy for Claude. Each row has Clear ✓ (turns green) and Undo; "Mark all clear ✓" stays. Cleared marks live on the server at `co/<co>/needsclr/<key>` `{k,ts,by,status:'clear'|'open'}` so all devices agree; key = hash of ts+who+action+detail. The same moment logged twice shows once. The old per-device mark (localStorage `gloDashSeen-<co>`) is ignored from now on.
  - Blocks: app.js `toast()` calls `DASH.onToast()`; a refusal message to a non-owner (e.g. "Only …", "Ask the owner", "Not saved online") is logged as action `blocked`. Errors: studio-tools.js logs them as `error` with co `gd`; an error from ccf.js counts for CCF.
  - **Owner queue for other features**: `DASH.ownerAsk(co,{title,detail,kind,tab,sub})` saves `co/<co>/ownerq/<id>` `{status:'open',by,byName,ts}`; it shows in Needs you with Open (goes to tab/sub) and Done ✓. kind = leave | approval | block | error | ask. Or a live list: `DASH.source(co,()=>[{icon,title,detail,btn}])`. Use this for roster leave requests and other approvals.
  - "Want a widget that isn't here?" in ＋ Add widget saves the owner's idea to `co/<co>/dashasks/<id>` `{text,ts,status:'open'}`. Check these and build them.
  - My note widget: `co/<co>/cfg/dashnote` `{list:[{text,ts}]}`.

## Next planned work
1. **CCF client link**: first version live 12 Dec 2026 at `quote.html` (managed in GLO Studio → CCF → Settings → Client link). Still to do: owner to add sample films, real reviews and prices for drone / extra crew / pre-shoot; private couple page live 12 Dec 2026 (`couple.html`). Next: live wedding-day schedule that shrinks flexible items around fixed times, vendor slot confirmation, family selfies for face recognition, planning guide, terms & conditions.
2. Later in the same link: wedding-planning guide, live wedding-day schedule (locked auspicious times, flexible items shrink by priority with minimums and travel buffers), vendor slot confirmation by tap or WhatsApp, family data collector (selfies for face recognition, rooms, contacts, mood board, songs, vendor details).
3. Staff chat in every app plus one combined inbox for the owner.
4. **Frame supplier orders:** out-of-stock frames collect per supplier in 📦 Outside work → one combined WhatsApp order (order no., size, border, glass, orientation, stand, clip, note). Built 14 Dec: Tue/Wed pop-up for Samanala (`supOrderRemind`).
5. **Stock reorder (owner decided 14 Dec 2026):** BUILT for ink 14 Dec (`inkModal` / `inkAlert` in app.js, move type `use`). Ink: staff tap "Opened new ink" when they put in a new one; that takes one spare off stock, and if it was the last spare, a "reorder now" alert goes to Anusha and whoever is on duty (clocked in) that day in that stock section (rule 9). Alert fires when spares left ≤ the item's Min (blank Min = 0). Other items: reorder level set item by item, still to decide with the owner. When a supplier delivery comes in short, staff mark it the same day so the item can be bought elsewhere.

## Change log
See `CHANGELOG.md`. Full older history: `README.md` version sections and `git log`.
