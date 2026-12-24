# Work times: how an app reports to the Management app

For the GLO Photo app (`src` = `photoapp`) and AI Studio (`aistudio`). Server side: `setup-ai-studio.sql` (this branch, tests in
`tests/ai-studio.sh`). NOT on the live database. Test copies only until Vasanth says yes to going live.

## Rules
- The Photo app records GLO staff and GLO orders only. Not the owner. The server refuses anybody else (`company`).
- Nothing before the person accepted the Photo app's own notice. The server checks this too (`notice`).
- Nothing while signed out, at lunch, on a break, or after going home. Such gaps are simply not there ("not recorded").
- Never: what is typed, pictures of the screen, window titles, websites, the place, or the name of any app that is not on the list below.
- Never used for pay. Attendance stays with `staff_clock`. Logging out never writes a clock-out.

## What is recorded
| | Mac | Windows |
|---|---|---|
| App in front | GLO Photo app, Photoshop, Lightroom Classic, Bridge, AI Studio | only the GLO Photo app, while its own window is active |
| Any other app | nothing at all, not even "other" | nothing at all |
| Active or idle | idle = 2 minutes without mouse or keys (system idle seconds, never which key) | the same, from the app's own window only |
| Order | the GLO order chosen or opened in the Photo app; it stays while the person works in Photoshop | the same |
| Files | names of photos opened, saved, printed in the Photo app itself, if known. Photoshop's open file: leave out | the same |

`app` values: `glo-photo-studio` (both systems), `com.adobe.Photoshop`, `com.adobe.LightroomClassicCC7`, `com.adobe.bridge`,
`com.candidcineframe.aistudio`. The Mac needs only the front app's bundle id and the idle seconds: no Accessibility or
Screen Recording permission.

If AI Studio's staff sign-in runs on the same Mac, both may record Photoshop. Send yours as usual: both rows are kept, and the server
counts the shared minutes once.

## Calls (Supabase `rpc`, the app's own studio sign-in, person from `pin_check` with `p_login` true)
Every answer is `{ok: true, ...}` or `{ok: false, error}`. `login` = nobody signed in with a PIN here in the last 18 hours: keep the rows and send
them when that person signs in again.

1. `notice_mine(p_version)` gives `{ok, accepted}`. `notice_accept(p_version, p_lang 'en'|'ta', p_text, p_app 'photoapp', p_device)`.
   `p_text` = exactly the words shown (20 to 8000 letters). `p_version` = 4 to 40 small letters and numbers, made from the words (a hash of both
   languages), so new words ask again. This replaces `staff_notice` and `app_notices` in the Photo app's `one-login.sql`: one list of consents, with the words.
2. `work_on(p_order, p_at)`: this person works on this order from now. `p_order` = the id of `co/gd/orders/<id>`, not the GD- number. `null` = on none any
   more (going home, order finished). `p_at` = the time of the tap. Gives `{ok, done, label}`; error `job` = no such order. Call it before `work_save`.
3. `work_save(p_list, p_now, p_live, p_device, p_src)` once a minute and at sign-out, up to 100 rows a call. `p_src` is always `photoapp`.
   `p_now` = the computer's clock at this moment: the server compares it with its own and puts all times right. `p_live` = name of the app in front, `null`
   when none on the list is, or idle. `p_device` = the computer's name. Gives `{ok, bad: [ids]}`: rows it will never take, keep them on the computer, don't send again.
4. `work_day(p_day)`: this person's own day, for a "My day" screen. Only the owner may ask for others.

One row:
```json
{"id": "k3f9a0c2d1e4b7", "job": "gd:<order id>", "app": "glo-photo-studio", "name": "GLO Photo app",
 "folder": null, "files": {"IMG_0412.jpg": 95}, "saved": ["IMG_0412-print.jpg"], "savedCount": 1,
 "start": "2026-12-25T04:10:00Z", "end": "2026-12-25T04:16:30Z", "active": 340, "idle": 50}
```
- `id`: 10 to 40 small letters and numbers, made once on the computer and never again for another row. Sending it again changes nothing or makes the same
  row longer, so nothing is counted twice.
- A new row starts when the person, order, app or folder changes. `active` + `idle` are seconds and never more than `end` - `start`.
- `files` = file name and active seconds. `job` null = no order chosen; the time is still kept. No customer name or phone number in any field: the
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
- EN: Which order you work on, and the names of the photos you open and save in this app.
- EN: Active and idle minutes in this app. On a Mac also in Photoshop, Lightroom, Bridge and AI Studio, when one of them is in front.
- TA: நீங்கள் எந்த ஆர்டரில் வேலை செய்கிறீர்கள், இந்தச் செயலியில் நீங்கள் திறக்கும், சேமிக்கும் படங்களின் பெயர்கள்.
- TA: இந்தச் செயலியில் வேலை செய்த நிமிடங்களும் வேலை செய்யாத நிமிடங்களும். Mac கணினியில் Photoshop, Lightroom, Bridge, AI Studio முன்னால் இருக்கும்போது அவற்றிலும்.

What is never recorded
- EN: What you type, or any other app you open. Nothing is recorded at lunch, on a break or after you sign out.
- TA: நீங்கள் தட்டச்சு செய்வது, நீங்கள் திறக்கும் வேறு எந்தச் செயலியும். மதிய உணவு நேரம், இடைவேளை, வெளியேறிய பின் எதுவும் பதிவாகாது.

Why
- EN: Work minutes never change your salary. Salary uses attendance only.
- TA: வேலை நிமிடங்கள் உங்கள் சம்பளத்தை ஒருபோதும் மாற்றாது. சம்பளத்துக்கு வருகைப் பதிவு மட்டுமே பயன்படும்.

Who can see it
- EN: Only Vasanth sees everybody's work minutes. You can see your own.
- TA: அனைவரின் வேலை நிமிடங்களையும் வசந்த் மட்டுமே பார்க்கலாம். உங்களுடையதை நீங்கள் பார்க்கலாம்.

How long (NOT decided: Vasanth's question; 12 months is only a suggestion, and nothing deletes them by itself yet)
- EN: Work minutes are kept for 12 months.
- TA: வேலை நிமிடங்கள் 12 மாதங்கள் வைக்கப்படும்.
