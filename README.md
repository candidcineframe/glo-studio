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
