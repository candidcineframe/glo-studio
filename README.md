# GLO Studio — studio software for GLO DIGITAL (Pvt) Ltd

Your own software: you own all of this code. It is plain HTML, CSS and JavaScript, with no build step and no monthly fee.

- **Website hosting:** GitHub Pages (free)
- **Database, sign-in and file storage:** Supabase (free plan: 500 MB database, 1 GB files)

Keep a copy of this whole folder in Google Drive or iCloud. If anything ever goes wrong, you or any web developer can put it back online from this folder.

## What's in the folder

| File | What it is |
|---|---|
| `index.html` | The look (black and gold) and the page shell |
| `app.js` | The whole software: counter, jobs, orders, money, stock, assets, team and settings |
| `config.js` | Your Supabase address and public key (**the only file you edit**) |
| `form.html` | The page customers open from WhatsApp to fill in their NIC or passport details |
| `setup.sql` | Creates the database tables and security rules in Supabase (run it once) |
| `data/seed.json` | Starter data: price list, staff, suppliers, settings and the December roster |
| `assets/` | Logos |

## Setting it up (about 30 minutes, once)

### 1. Supabase project
1. Go to supabase.com and sign in with GitHub.
2. Click **New project**. Name it `glo-studio` and choose region **Mumbai** (or Singapore).
3. Save the database password somewhere private. You won't need it day to day.
4. Open **Project Settings → API** (or **Data API**). Copy:
   - the **Project URL**
   - the **anon / publishable** key

   Never copy the `service_role` or secret key into any file.

### 2. Create the tables
Open **SQL Editor → New query**, paste the whole of `setup.sql`, and click **Run**. You should see "Success".

### 3. Accounts (only two)
1. Go to **Authentication → Sign In / Providers**. Turn **OFF** "Allow new users to sign up".
2. Go to **Authentication → Users → Add user → Create new user** and create two users, ticking "Auto confirm" for each:
   - **Owner:** your own email and a strong password. This works on any device, anywhere.
   - **Studio device:** for example `studio@glodigital.lk`, with a different strong password. Only you know it. You type it once on each studio computer and the studio phone, and staff then use their PINs.

   Anusha and the staff can only use devices where you have signed in the studio account.
3. Go to **Authentication → URL Configuration** and set the Site URL to your app address (step 4).

### 4. Put the code online (GitHub Pages)
1. On github.com (user **candidcineframe**), create a **New repository** named `glo-studio`. Set it to **Public**, because free GitHub Pages needs that. The code holds no passwords or data, so this is safe.
2. Edit `config.js`:
   ```js
   window.GLO_CONFIG = {
     supabaseUrl: 'https://xxxx.supabase.co',
     supabaseKey: 'your anon / publishable key',
     ownerEmail: 'you@example.com',
     company: 'gd'
   };
   ```
3. Upload all the files and folders: on the repository page, click **Add file → Upload files**, drag everything in, then click **Commit**.
4. Go to **Settings → Pages**, choose Source **Deploy from a branch** and branch **main / (root)**, then click Save.
5. After a minute it is live at `https://candidcineframe.github.io/glo-studio/`.

### 5. First start
Open the address, sign in with the **owner** email, and press **Load starter data**. Then:
- In **Settings → Staff & counter**, change every PIN (only you can see them) and set the basic salaries.
- In **Settings → Studio & policies**, add your own phone number so you get the day report.

### 6. Your own domain (optional)
To use `app.candidcineframe.com`:
1. In Squarespace, go to **Domains → candidcineframe.com → DNS** and add a **CNAME** record: host `app`, value `candidcineframe.github.io`.
2. In GitHub, go to **Settings → Pages → Custom domain**, enter `app.candidcineframe.com`, save, and tick **Enforce HTTPS** once it appears.
3. Update the Site URL in Supabase (step 3) to the new address.

Your main website on Squarespace is not affected.

## Every day
- Staff tap their name, enter their PIN and clock in. Only one person can bill at a time; the counter passes to the next person automatically when someone goes for lunch.
- If the internet drops, keep working. Changes are saved on that computer and upload by themselves when the connection is back (the dot next to your name turns grey while offline).
- Each week: **Money → Reports & export → Download full backup**. Keep the file in Google Drive or iCloud.
- Each month: download the month's Excel for Anusha or the auditor. The accounting year runs 1 April to 31 March.

## Notes
- **Free plan pause:** Supabase pauses a free project only after a week with no use. Daily use keeps it awake. If it ever pauses, log in to supabase.com and click **Restore**.
- **Security:** the database only accepts the two signed-in accounts. A staff member on a studio computer could, in theory, change records through the browser's developer tools. Every change is stamped with who did it and when, and backups let you restore anything. Never share the owner password.
- **Changing the software later:** edit the files and upload them again to GitHub. Any developer who knows HTML and JavaScript can work on it, and Claude can too.
- **Candid Cine Frame (stage 2):** the same code with `company: 'ccf'` in its own folder and repository. Its data is kept separately under `co/ccf/`.

## Candid Cine Frame (added 29 Nov 2026)

Use the **GLO DIGITAL / CANDID CINE FRAME** switch at the top. Only you and Anusha see the switch.

**First time:**
1. Upload the new files to GitHub: `index.html`, `app.js`, `ccf.js`, `manifest.json`, `sw.js`, `data/ccf-seed.json` and the new pictures in `assets/`.
2. Switch to CANDID CINE FRAME and press **Load CCF starter data**. This loads:
   - the packages and commission rates
   - the team: Raju PIN 5001, Prakash PIN 5002 (change both in CCF Settings)
   - drives 01–05 and the WD drives
   - jobs 689–720
   - the old jobs still waiting for selection or confirmation
   - the Austriya ledger

**Raju working from home (CCF only):**
1. In Supabase, go to **Authentication → Users → Add user**. Enter `harishanth@candidcineframe.com` and a password, and tick Auto confirm.
2. In the **SQL Editor**, run `setup-ccf.sql`. It links that email to Raju and limits what home logins can see: CCF jobs, the calendar, drives and their own pay only. They get no money, quotations, Austriya or GLO DIGITAL.
3. Raju opens the app address at home and signs in with that email and password.

To add another home login later, create the user, then run:
`insert into public.restricted_users (email, staff_id) values ('name@candidcineframe.com','prakash');`
Use the person's id from the starter data: `harishanth` or `prakash`.

## Version 3 (30 Nov 2026)
Upload every file again: `index.html`, `app.js`, `ccf.js`, `form.html`, `manifest.json`, `sw.js`, the `assets` folder (it has the new logo and icons) and the `data` folder.
Then run **setup-v3.sql** once in the Supabase SQL Editor. This lets Raju and Prakash use team chat and records when they sign in.
After uploading, remove and re-add the home-screen icon on phones and tablets so they pick up the new version.

## Client gallery (1 Dec 2026)
Clients pick photos, check album pages and review the film on one private link. No sign-in for the client.

**First time:**
1. Upload these files to GitHub: `gallery.html`, `gallery-admin.js`, `index.html`, `ccf.js` and `assets/ccf-logo-white.png`.
2. In Supabase, open **SQL Editor → New query**, paste the whole of **setup-gallery.sql** and click **Run**. (It also creates the `gallery` storage bucket.)
3. Reload the software. Candid Cine Frame now has a **Galleries** tab, and every job has a **Client gallery** section.

**Each job:**
1. Open the job → **Create gallery**.
2. **Photos:** drag the edited-photos folder onto the box (sub-folders such as *01 Getting ready*, *02 Ceremony* become sections). The computer makes 2000 px previews with a light CCF logo; originals stay on your drives.
3. Press **Send photo link** — it ticks *Sent for selection* and opens WhatsApp with the link.
4. When the client presses *Send my selection*, the job ticks **Customer selected** by itself. Press **Download picked list** for Raju (or *Copy for Lightroom search*: paste into Library → Text → Filename → Contains).
5. **Album:** export each designed sheet as a JPG (01, 02, 03…) and drop them in. The client taps on a page to mark a correction. After fixing, remove the old pages, add the new ones and press **Start round 2**.
6. **Film:** export a 720p preview from the very start of the Final Cut project and upload it (or paste a YouTube *unlisted* link). The client adds notes at exact moments. Then use **Add notes to Final Cut project…** with *File → Export XML* of that project: you get a copy of the project with red to-do markers. Import it with *File → Import → XML*.

**Space:** the free Supabase plan has 1 GB for files and a 50 MB limit per file. About 600 previews take roughly 250–350 MB, so press **Remove photo previews** once a selection is done (the picked list stays). For full-length films, use a YouTube unlisted link, or move to the Supabase Pro plan (100 GB) and raise the upload limit under Storage settings.

**Own address (optional):** GitHub Pages gives one custom address per repository. The link works as `…/gallery.html?g=…` on your app address. For `gallery.candidcineframe.com`, make a second repository with `gallery.html` (renamed `index.html`), `config.js` and the `assets` folder, then set that address in **Gallery settings → Gallery web address**.

## Version 4 (1 Dec 2026)
Upload: `index.html`, `app.js`, `ccf.js`, `studio-tools.js`, `gallery.html`, `gallery-admin.js`. Then run **setup-v4.sql** once in Supabase.
- **Activity log** (owner only): Settings → Activity log. Who did what, errors included. Kept 30 days, then removed by itself.
- **Monthly summary**: Money → Reports & export → Print monthly summary (day by day, order numbers, money received, totals).
- **Monthly archive & clean-up** (owner): same page. Step 1 downloads the month to a file for Google Drive; step 2 removes only finished work from that month. Bring it back with Restore from file.
- **Gallery**: film can be a Google Drive link (share it as "Anyone with the link"); clients type the time with each note. Album pages no longer reload after each note.

## Version 5 – Part 1 (1 Dec 2026)
Upload: `index.html`, `app.js`, `ccf.js`, `pay-tools.js`. No database step.
- **Salary** (Team → Salary): new rules (basic + daily incentive, leave, late fines with free days, half days, days off worked, mistakes, cap at the incentive with warning). All rules and each person's pay/hours are under **Salary rules** (owner only). Tick "OK" on a day to approve a leave, early finish or late arrival.
- **Upload attendance (Excel)** (owner): reads Anusha's sheet (name, then Date / In / Out), shows a check screen, then saves.
- **Wastage → Charge to staff** (owner and Anusha): the cost goes on that person's salary.
- **Cheques** (Money → Cheques): register, HNB cheque printing (178 × 90 mm), test print, position fine-tuning, matching to bank lines.
- **Chat pop-ups**: every new message pops up with a sound until "Seen"; your own messages show who has seen them.

## Version 5 – Part 2 (1 Dec 2026)
Upload: `index.html`, `app.js`, `pay-tools.js`, `hr-tools.js`. No database step.
- **Team → Staff files** (owner & accounts): each person's details (NIC, address, joined date, EPF number, bank…), letters on the letterhead (appointment, confirmation, warning, staff rules & culture), **EPF / ETF** monthly sheets for Form C and Form R4 with a "write cheque" button, and editable letter wording (owner).
- **Money → Statements**: a statement for each bank account with running balance, search and dates. Add BOC / Commercial or more accounts under **Accounts**.

## Version 6 (2 Dec 2026)
Upload: `index.html`, `app.js`, `ccf.js`, `plan.js`, `help.js`. Then run **setup-v6.sql** once in Supabase.
- **Login by section**: staff tap Counter, Photographer, Designer, Frame section, Accounts, Candid Cine Frame or Owner, then their name. **Role** (Settings → Staff & counter) is each person's main section; the ticks add sections they can switch to (button next to their name).
- **Opening cash**: the first counter login of the day asks for it. It can only be saved once a day (saving again replaces it). Owner/Anusha can remove a wrong cash line with ✕ under Money → Cash.
- **Jobs** have Photo / Design / Frames buttons; each section opens on its own work.
- **Today** tab (and 📋 button): each person's tasks from the morning email check + their pending work in the software. Tick when done.
- **Automatic plan**: every morning at 5:43 Claude reads Gmail and writes a "GLO PLAN" event in the **GLO Plan** Google calendar. From 6:30 to 11 am Supabase reads that calendar every 30 minutes. Paste the calendar's *Secret address in iCal format* in Settings → Today's plan. You can also type the plan by hand there.
- **Candid Cine Frame**: after ticking a step the job stays open; link box optional; quotations can be deleted (owner/Anusha).
- **Help** (❓ at the top, also on the login screen): search in English, Tamil or Tanglish; short numbered steps; handbook to print or save as PDF; what's new.

## Version 7 (2 Dec 2026)
Upload everything (drag all files and folders). Run **setup-v6b.sql** once in Supabase if you haven't (home logins can save "Seen").
- **Chat**: 💬 button bottom-right opens a side panel that stays open while you use the app. New messages show as a small card with Seen; messages ticked **⚠️ Important** pop up in the middle until Seen. Job chats pop up only for that job's team (crew, who-does-what, people who ticked steps or wrote in it) plus owner and Anusha. 📷 photos and pasted screenshots.
- **CCF team clock**: lunch, short break, back and clock out with PIN on Home; Team page shows late minutes after 9:10 and break times.
- **Invoices like QuickBooks**: ✎ Edit invoice lines — package line plus any lines with quantity × rate, per-line discount, whole-invoice discount, note. Only the owner, plus people ticked in CCF Settings → "Who can change prices & invoices". Quotation extras also have quantity × rate.
- **Booking details**: main contact + other contacts with roles, WhatsApp group, venue Maps link and other places per event, "Included for this event", invitation/reference photos, advance proof; payment proof on every payment.
- **Jobs**: Delete job (owner, no payments), upcoming jobs show no tick buttons, crew rows fixed, "What's included for this client".
- **Job 731** (Dharanya & Prem, 6 Dec) ready under Jobs → Import now (delete the test 731 first).

## Version 7.1 — fixes (9 Dec 2026)
Upload: `index.html`, `app.js`, `ccf.js`. No database step.

- **Wastage can be entered again.** "Log wastage / redo / own use" (Jobs page and Stock → Wastage) opened the read-only monthly list instead of the entry form, so nothing could be saved. Two different functions had been given the same name in `app.js`; the second one replaced the first. The list view is now `wasteListModal` and the dashboard link points at it.
- **A payment can be corrected or removed** (Candid Cine Frame). Each line under "Payments so far" now has **✎ Edit** and **✕**. Editing keeps the same receipt number, asks why it is being corrected, and shows "corrected by … · was Rs …" under the line from then on. Both actions write a note into the job chat and message the owner. Allowed for the owner and anyone ticked in CCF Settings → "Who can change prices & invoices".

## Version 7.2 — the counter freeze and the lost PIN (10 Dec 2026)
Upload: `index.html`, `app.js`. No database step.

One missing line caused both problems reported on 10 December.

`S` (the app's in-memory store, top of `app.js`) listed every collection except **`tasks`** and **`voice`**. Both are read during the very first render — `myTasks()` and `myVoice()` run on the Jobs screen — but they only become arrays later, when their Supabase subscription answers. In that gap they are `undefined`, so the render throws *"Cannot read properties of undefined (reading 'filter')"*, stops half-way, and the screen appears stuck. The activity log shows this hitting the counter PCs several times a day since at least 9 December.

The lost PIN follows from the same throw. `put()` ran `applyLocal(...)` and then `schedule()` **before** `await Store.write(...)`. When `schedule()` threw, the function exited and the record never reached Supabase — it existed only in that computer's memory. After the restart the app re-read the server copy and the old PIN came back.

Three changes:
- `tasks:[]` and `voice:[]` added to `S`, so nothing is ever `undefined` during a render.
- `applyLocal` now creates a missing collection (`S[coll]||(S[coll]=[])`) instead of silently discarding the record.
- `put()` wraps `schedule()` in try/catch, so a failed redraw can never stop a record being saved.

## Version 7.3 — the owner is told when someone else changes money (10 Dec 2026)
Upload: `index.html`, `ccf.js`. No database step.

Anusha is now ticked under CCF Settings → "Who can change prices & invoices", so she can fix a total or correct a payment without waiting. So that a price change is never silent, three things now message the owner the moment they happen, as an **⚠️ Important** chat message that pops up in the middle of the screen until it is marked Seen:

- **Bill changed** — names what moved: total, package price, discount, number of extra lines, and whether the bill was marked final. It ends with the balance after the change.
- **Payment corrected** — the old amount, the new amount and the reason that was typed in.
- **Payment removed** — the amount and its receipt number.

Each one says who did it, and the activity log still records it separately. Nothing is sent when the owner makes the change himself.
