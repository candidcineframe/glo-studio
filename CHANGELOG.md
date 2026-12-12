# CHANGELOG

One line per change, newest first: date · tool · what changed and why. Every tool (Claude, Antigravity, ChatGPT, human) adds its line before finishing.

- 2026-12-12 · Claude · CCF Shoot home-screen icon (maroon CCF logo + SHOOT) and its own manifest · so the iPhone home-screen icon shows the CCF logo instead of a blank page
- 2026-12-12 · Claude · Apple Watch via iPhone Shortcuts: table watch_tokens + functions watch_make / shoot_tap (setup-watch.sql, applied). Actions next / done / status act on the crew member's nearest shoot (±days), today's steps in the shoot's time zone (place kl = Kuala Lumpur, else Colombo), and return one sentence for the watch. CCF Shoot → Schedule → ⌚ Apple Watch: create key, copy, test, 7-step Shortcuts guide.
- 2026-12-12 · Claude · CCF Shoot: (1) ⏱ Live day on Schedule — Start now / Done per step; fixed (🔒) times never move; when late, flexible steps shrink ("Shorten first" steps like photo shoots first, then normal, never "Keep full time") down to their minimum; when early, the spare time goes to the next "Shorten first" step; travel time between venues from map pins (×1.35 road factor, 25 km/h, +10 min); red warning if a fixed time can't be kept; refreshes every minute. New step fields: day, how long, fixed, if-late priority, can-shrink-to, where. (2) iPhone look (system font, grouped lists, translucent bars, iOS switches/sheets/toast). Fixed a name clash (hhmm) before release. Job 734 timetable: days added, "Leave hotel 7:45" and a fixed THALI 10:00 on 13 Dec added from the job notes.
- 2026-12-12 · Claude · Client link: "✨ Build your own" tab — couple picks photography level, video level, album + sheets, hours, groom's side, drone, extra teams; priced as the cheapest matching package + add-ons (extra hours only beyond the longest matching package, so short packages are never stretched below a longer package's price); no match → "Ask for a quote on WhatsApp". Tabs wrap on phones.
- 2026-12-12 · Claude · Client link prices from owner: drone (with flying permission) Rs 50,000, extra team Rs 75,000 per team. Drone add-on hidden when the chosen package already includes a drone.
- 2026-12-12 · Claude · Events can be marked done (event.done): "Mark done / ✓ Done" button on each event in the CCF job; couple page shows a green tick. Job 734 events 1–3 (11 Dec) marked done.
- 2026-12-12 · Claude · Couple page: Photos section with one row per event (gallery sub-folder = event, with first photo, count) opening gallery.html filtered to that event (new ?sec= parameter); couple_open now returns the job's galleries and their sections.
- 2026-12-12 · Claude · Couple page redesigned like a native iPhone app (owner's request: feel normal, no confusion): lock-screen PIN pad, large titles, grouped lists like Settings, bottom tab bar (Home / Plan / Share), back button, Cancel/Done edit sheets, switches, Saved toast, dark mode, Add to Home Screen. Saves on Done.
- 2026-12-12 · Claude · Couple page: "Hide payments from the couple" tick per job (job.couple.hideMoney; couple_open returns no money). Turned on for job 734 (owner's friend's wedding). Couple link for 734 made for testing.
- 2026-12-12 · Claude · Couple area live: couple.html (PIN screen; home with events, payments, balance due date, progress; family adds people, places, vendors, wedding-day times with fixed auspicious times, style & songs, social media permission; share with family on WhatsApp; autosaves). GLO Studio CCF job → "Couple's private page": Make couple link (random 14-letter code + 6-digit PIN), Send on WhatsApp, What they added, New PIN.
- 2026-12-12 · Claude · Couple area, database part: tables couple_links / couple_data and PIN-checked functions couple_make, couple_open, couple_save (setup-couple.sql, applied). 5 wrong PINs lock the link for 15 minutes. Page couple.html and the GLO Studio button still to come.
- 2026-12-12 · Claude · CCF Shoot: new jobs with the standard schedule now start with "Set every camera clock to phone time · photo of the phone clock on each camera" (15 min before the first step), so AI Studio can sort all cameras by time. Board item 5.
- 2026-12-12 · Claude · CCF client link: new public quote.html (packages from GLO Studio, extras, instant quote, WhatsApp to +94 77 888 9768, films with the couple's venue first, galleries, reviews, after-booking steps); Supabase function ccf_public_offer() (setup-client-link.sql) shares only visible packages + web settings; GLO Studio CCF Settings gets a "Couples see it" column and a Client link section; old Platinum (2024–25) hidden from couples. Why: a couple is waiting for the link before 20 Dec.
- 2026-12-12 · Claude · Added HANDOVER.md, CHANGELOG.md, AGENTS.md and backup branch backup-2026-12-12 (the version before this change) so any AI tool can continue the work; owner's rule that every app keeps a handover, a log and old versions.

## Earlier changes (from git history)
- 2026-12-11 · remove temp file
- 2026-12-11 · temp: ChatGPT gear pictures
- 2026-12-11 · remove temp gear photo file
- 2026-12-11 · temp: gear photos from packing pictures
- 2026-12-11 · CCF Shoot: bring back drawn gear pictures (only packing photos removed)
- 2026-12-11 · CCF Shoot: remove packing photos section
- 2026-12-11 · CCF Shoot: show only real gear photos, no drawn pictures
- 2026-12-11 · CCF Shoot on GitHub + Supabase (shoot/): same app, data in Supabase, GLO Studio sign-in
- 2026-12-11 · Add Forgot password link and reset page (reset.html) for staff sign-in
- 2026-12-11 · Keep owner's unlock when chats are marked read
- 2026-12-10 · Add files via upload
- 2026-12-08 · Load images from fresh addresses so phones drop the broken cached redirect
- 2026-12-08 · Dashboard: tap stock gaps or wastage to see the details
- 2026-12-08 · Money > Refunds: show refunds paid straight on a bill (e.g. GD-0326 Rs 855), not counted twice in profit
- 2026-12-08 · Pop-up close (X) button clickable above content; Close button on idea cards
- 2026-12-08 · Boss tasks: Update button, and a status request every 2 working hours without an update (falls under the reply rule)
- 2026-12-08 · Idea board for both companies: sticky-note board with options, prices, comments, likes and owner approval
- 2026-12-08 · Reply rule: include accountant in owner's unlock list
- 2026-12-08 · Reply rule: warn GLO staff after 1h without reply, lock after 3 misses until owner unlocks
- 2026-12-08 · Cleaning reminder pop-up at staff login
- 2026-12-07 · CCF jobs: backup can be marked Photos only / Video only / both; flags the missing half until it is backed up
- 2026-12-07 · Add CLAUDE.md deploy note (run bump.sh)
- 2026-12-07 · Version label at the top + 'New version available' banner that auto-updates (bump.sh sets the build)
- 2026-12-07 · Counter cash out: choose company (GLO DIGITAL or CCF); CCF spending from the GLO drawer is recorded as owed between companies
- 2026-12-07 · CCF jobs can order prints/frames from GLO Digital; counter sets the ready date; billed to GLO STUDIO monthly
- 2026-12-07 · Orders: supplier required when the work is started/accepted (still optional at billing)
- 2026-12-07 · Orders: supplier optional at billing, required before marking ready
- 2026-12-07 · Supplier check: items collected but not billed carry forward to the next month
- 2026-12-07 · Bump app version
- 2026-12-07 · Revert "Orders: Supplier / outside work button on every order so counter staff can set or change the supplier after billing"
- 2026-12-07 · Orders: Supplier / outside work button on every order so counter staff can set or change the supplier after billing
- 2026-12-06 · Fix Team > Attendance crash (leftover lunchE reference)
- 2026-12-05 · Salary: per-person EPF start month (epfFrom)
- 2026-12-05 · Salary: lunch rule calculated silently (no text on the app)
- 2026-12-05 · Salary: company lunch rule – lunch over 30 min = Rs 200 from incentive (from 6 Dec), editable on the rules page
- 2026-12-05 · Attendance: lunch time pairs each lunch-out with the next back (double lunch press no longer miscounts)
- 2026-12-05 · Payslip: attendance section (days worked, full/half days, leave, Poya, overtime hours)
- 2026-12-05 · Salary: remove old-method column, show take-home (incentive as one amount) on staff view and payslip; remove example from salary letter
- 2026-12-05 · Chat: GD / CCF / Both switch – separate team channels and people lists for GLO Digital and Candid Cine Frame
- 2026-12-05 · Chat: Clear chat (hide old messages, Show to view) and delete own message within 15 minutes
