# Work times: how an app reports to the Management app

For the GLO Photo app (`src` = `photoapp`) and AI Studio (`aistudio`). Server side: `setup-work-times.sql` (this branch, tests in
`tests/ai-studio.sh`), a script of its own: the notice, the work times and the owner's live view, nothing of Candid Cine Frame's job screen, chat or place at
clock in. Runs after `setup-staff-apps.sql`. NOT on the live database. Test copies only until Vasanth says yes to going live.

## Rules
- The Photo app records GLO staff and GLO orders only. The server refuses the owner and anybody else (`company`).
- Nothing before the person accepted the Photo app's own notice, in the version that names what is recorded. The server checks
  exactly that version (`notice`); an older one does not count.
- Nothing while signed out, at lunch, on a break, or after going home. Such gaps are simply not there ("not recorded").
- Never: what is typed, pictures of the screen, window titles, websites, the place, photo or folder names (they can hold customers' names),
  or the name of any app that is not on the list below.
- Never used for pay. Attendance stays with `staff_clock`. Logging out never writes a clock-out.

## What is recorded
| | Mac | Windows |
|---|---|---|
| App in front | GLO Photo app, Photoshop, Lightroom Classic, Bridge, AI Studio | only the GLO Photo app, while its own window is active |
| Any other app | nothing at all, not even "other" | nothing at all |
| Active or idle | idle = 2 minutes without mouse or keys (system idle seconds, never which key) | the same, from the app's own window only |
| Order | the GLO order chosen or opened in the Photo app; it stays while the person works in Photoshop | the same |
| Files | only how many: photos opened, and photos saved or printed, in the Photo app itself | the same |

`app` values: `glo-photo-studio` (both systems), `com.adobe.Photoshop`, `com.adobe.LightroomClassicCC7`, Bridge,
`com.candidcineframe.aistudio`, and the moment row `glo-photo-studio.photoshop` (below). Bridge's id can end in its version: take every id that starts with `com.adobe.bridge`, and send the id as the Mac gives it. The Mac needs only the front app's bundle id and the idle seconds: no Accessibility or
Screen Recording permission.

**Opened in Photoshop** (asked for by the GLO PHOTO APP project, 26 Dec 2026): when a photo is sent from the Photo app to Photoshop, one row with `app` =
`glo-photo-studio.photoshop`, `name` = `Opened in Photoshop`, `start` = `end` = that moment, `active` = `idle` = 0, `fileCount` = `savedCount` = 0, and the order in `job`.
It says who opened it, for which order and when. It never says the photo's name, and it is not work time: it adds no minutes anywhere. An `id` of its own, like
every row; the running `glo-photo-studio` row goes on. The server takes it as it is (checked in `tests/ai-studio.sql`), nothing in the script changed.
**Not with real staff before the notice names it**: new words, so Vasanth's yes again and a new `p_version`. After 3 months it is deleted like the other rows; the monthly totals don't have it.

If AI Studio's staff sign-in runs on the same Mac, both may record Photoshop. Send yours as usual: both rows are kept, and the server
counts the shared minutes once.

## Calls (Supabase `rpc`, the app's own studio sign-in, person from `pin_check` with `p_login` true)
Every answer is `{ok: true, ...}` or `{ok: false, error}`. `login` = nobody signed in with a PIN here in the last 18 hours: keep the rows and send
them when that person signs in again. `person` = somebody else is signed in here than `p_who` says: nothing was saved, keep the rows, send them when their person is back.

1. `notice_mine(p_version)` gives `{ok, accepted}`. `notice_accept(p_version, p_lang 'en'|'ta', p_text, p_app 'photoapp', p_device)`.
   `p_text` = exactly the words shown (20 to 8000 letters). `p_version` = 4 to 40 small letters and numbers, made from the words (a hash of both
   languages), so new words ask again. This replaces `staff_notice` and `app_notices` in the Photo app's `one-login.sql`: one list of consents, with the words.
2. `work_on(p_order, p_at, p_who, p_notice)`: this person works on this order from now. `p_order` = the id of `co/gd/orders/<id>`, not the GD- number. `null` = on none any
   more (going home, order finished). `p_at` = the time of the tap. Gives `{ok, done, label, last}`; error `job` = no such order. Call it before `work_save`.
3. `work_save(p_list, p_now, p_live, p_device, p_src, p_who, p_notice)` once a minute and at sign-out, up to 100 rows a call. `p_src` is always `photoapp`.
   `p_who` = whose rows these are, as `gd:<staff id>`, needed. `p_notice` = the version of the notice this build shows and that person accepted, needed.
   `p_now` = the computer's clock at this moment: the server compares it with its own and puts all times right. `p_live` = name of the app in front, `null`
   when none on the list is, or idle. `p_device` = the computer's name. Gives `{ok, bad: [ids], last}`: rows it will never take, keep them on the computer, don't send again.
   `last` = today's last clock tap (`in`, `lunch`, `back`, `brk`, `brkback`, `out` or null), also from another app: at `lunch`, `brk` or `out` stop recording
   until it changes. The live view then shows nobody at work, whatever `p_live` says.
4. `work_day(p_day)`: this person's own day, for a "My day" screen. Only the owner may ask for others.

One row:
```json
{"id": "k3f9a0c2d1e4b7", "job": "gd:<order id>", "app": "glo-photo-studio", "name": "GLO Photo app",
 "fileCount": 3, "savedCount": 1,
 "start": "2026-12-25T04:10:00Z", "end": "2026-12-25T04:16:30Z", "active": 340, "idle": 50}
```
- `id`: 10 to 40 small letters and numbers, made once on the computer and never again for another row. Sending it again changes nothing or makes the same
  row longer, so nothing is counted twice.
- A new row starts when the person, order or app changes. `active` + `idle` are seconds and never more than `end` - `start`.
- `fileCount` = photos opened, `savedCount` = saved or printed. File and folder names that are sent anyway are thrown away. `job` null = no order chosen; the time is still kept. No customer name or phone number in any field: the
  server finds the order's number and name itself.

## Offline
Keep the open row on the disk at least every 30 seconds and at every change, written whole (new file, then swap). Send again with the same `id` until the
answer has `ok: true`; only then delete. Up to 60 days back. A silence of more than 20 seconds between two looks is a computer that slept: close the row,
that time is nobody's. Each row belongs to the person who was signed in; never send one person's rows under another's sign-in.

## Prices
None of these calls gives a price, payment, phone number or note. Orders and Billing in the Photo app keep their own rules.

## Notice: lines for the Photo app
Draft. A lawyer checks the words and a good Tamil reader the Tamil before real staff see it. The lines the app already has stay, these are added.

What is recorded
- EN: Which order you work on, and how many photos you open, save and print in this app. Not their names.
- EN: Active and idle minutes in this app. On a Mac also in Photoshop, Lightroom, Bridge and AI Studio, when one of them is in front.
- TA: நீங்கள் எந்த ஆர்டரில் வேலை செய்கிறீர்கள், இந்தச் செயலியில் எத்தனை படங்களைத் திறக்கிறீர்கள், சேமிக்கிறீர்கள், அச்சிடுகிறீர்கள். படங்களின் பெயர்கள் அல்ல.
- TA: இந்தச் செயலியில் வேலை செய்த நிமிடங்களும் வேலை செய்யாத நிமிடங்களும். Mac கணினியில் Photoshop, Lightroom, Bridge, AI Studio முன்னால் இருக்கும்போது அவற்றிலும்.

NOT YET APPROVED, for "Opened in Photoshop", to go in with the next words Vasanth is asked about:
- EN: When you open a photo in Photoshop from this app: the time and the order. Not the photo's name.
- TA: இந்தச் செயலியிலிருந்து ஒரு படத்தை Photoshop-இல் திறக்கும்போது: நேரமும் ஆர்டரும். படத்தின் பெயர் அல்ல.

What is never recorded
- EN: What you type, or any other app you open. Nothing is recorded at lunch, on a break or after you sign out.
- TA: நீங்கள் தட்டச்சு செய்வது, நீங்கள் திறக்கும் வேறு எந்தச் செயலியும். மதிய உணவு நேரம், இடைவேளை, வெளியேறிய பின் எதுவும் பதிவாகாது.

Why
- EN: Work minutes never change your salary. Salary uses attendance only.
- TA: வேலை நிமிடங்கள் உங்கள் சம்பளத்தை ஒருபோதும் மாற்றாது. சம்பளத்துக்கு வருகைப் பதிவு மட்டுமே பயன்படும்.

Who can see it
- EN: Only Vasanth sees everybody's work minutes. You can see your own.
- TA: அனைவரின் வேலை நிமிடங்களையும் வசந்த் மட்டுமே பார்க்கலாம். உங்களுடையதை நீங்கள் பார்க்கலாம்.

How long: 3 MONTHS, chosen by Vasanth on a card in the GLO PHOTO APP project (told here 25 Dec 2026). The server has one setting, `work_keep(months)`, owner only, 3 to 60,
OFF at first: it MUST be set to 3 in the same step in which the notice goes live, or the notice is not true (AI Studio's `notice-work.sql` sets it). When it is on, rows older than that many whole months become one total per person, month and order (`work_totals`), and the rows are deleted. The notice says:
- EN: The details are kept for 3 months. After that only the total minutes per month and order.
- TA: விவரங்கள் 3 மாதங்கள் வைக்கப்படும். அதன் பின் மாதத்துக்கும் ஆர்டருக்கும் மொத்த நிமிடங்கள் மட்டும்.
