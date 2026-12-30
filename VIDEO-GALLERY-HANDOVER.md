# Video gallery for Candid Cine Frame couples: handover

Written 28 December 2026 by Claude for another Claude in another account. You need nothing but this note, the code on GitHub and the owner. There is no password, PIN or secret key here: ask the owner to connect what you need.

**State, 28 December 2026: built and tested with made-up couples, NOT live.** Branch `claude/project-thread-vvhymn`, pull request 58 (joined with `main` on 30 December). Part 0 is how it is; the parts after it are the brief it was built from. Where they differ, part 0 is right.

## 0. How it is built
- **One page for both, not two:** `films.html?g=<gallery id>` is for checking a film and for the finished film. The owner asked for marking changes and downloading in the same gallery. There were no films in the live database, so no couple was using the Film tab. `gallery.html?...&tab=video` still works: it opens this page.
- **Files:** `films.js` = the page. `film-core.js` (`window.FILM`) = links, times, how a change is written, Final Cut Pro XML; used by the page and by `gallery-admin.js`, so it must stand before it in `index.html`. The studio side is "films" in `gallery-admin.js`.
- **No change in the database.** A film = `gallery_item` of kind `video`; `section` = the event; `url` or `path` = what plays. The rest is in `gallery.data.films[item id]`: `hd`, `uhd`, `dl` (download link), `pic`, `ch` chapters, `len`, `done`, `doneAt`, `off` (removed, can be put back), `xml`. `gallery.data.keepDays` and `gallery.data.songs` for the whole gallery.
- **Changes** are rows of `gallery_note` in plain words: `until 2:40 · Make it shorter`, `♪ https://youtu.be/... from 1:05 · For the entrance` (`FILM.pack`, `FILM.unpack`). One round, then the studio can allow another. It is one "send" for all films that are not finished.
- **Players:** YouTube and a direct file have the timeline, HD/4K and the song test (YouTube: quality only in its own wheel). Google Drive plays only in Google's frame, so the couple types the time and there is no song test.
- **Song test** (`play2`, `together`): two players started together and put back into step when more than 0.3 s apart. Nothing is saved or mixed. A song from the phone stays on the phone. Off until the owner ticks it in a gallery's film settings.
- **Final Cut Pro:** drop the `.fcpxml` or `.fcpxmld` on the film. It is kept in the private store `files`; chapter markers become the chapters. "Download for Final Cut" gives a copy of the project, "... - client changes", with a to-do marker for every open change.
- **`&v=1`** = link for the family: only the watching parts are shown. It is the same secret code, so it is a courtesy, not a lock: who takes `&v=1` off sees the gallery. A real lock needs an own code in the database: owner's yes first.
- `films.html` tells YouTube the name of our site (`referrer strict-origin`); with none YouTube refuses to play (error 153).
- `&check=1` = our own team looks at a real gallery: everything can be tried, nothing is saved. For another photographer's clients `tools/plain-gallery/build.py` also makes a films page without our name.
- **Tests:** `tests/ui/films.js`, `tests/ui/films-admin.js`, `tests/ui/one-look.js`. Test copy: `sh tests/one-look-demo/films.sh FILMS 4k`, then `node tests/one-look-demo/build.js OUT FILMS`.
- **Not tested yet, needs the owner:** real YouTube links, a real iPhone (Safari may ask for a press on the song first), import in the real Final Cut Pro, 4K on a real device.
- **Decided by the owner, 28 December 2026:** films are watched on unlisted YouTube and downloaded from a Google Drive link.
- **Open for the owner:** how many days films are kept, then going live.

## 1. Who and what
- Owner: Vasanth. Two separate companies: **Candid Cine Frame** (wedding photos and films, Colombo) and **GLO DIGITAL** (studio and shop). This page is Candid Cine Frame only.
- The owner's words, 28 December 2026: video gallery, photo gallery and the event planner "all should look alike, all should work together". The black photo gallery was "different".
- Vasanth often speaks by voice, so words can be misheard. Use plain, short English. Let them finish, say it back, wait for a yes. "Looks good" is not a yes to going live.

## 2. What the page should do
One private page per couple where they watch and share their films. It is the last step: planner, wedding day, photo gallery and album, films.
1. **Top:** a large picture, the couple's names, date and venue. Buttons "Watch the highlight" and "Share with family".
2. **Films:** Wedding Highlight, Full Wedding Film, Bride Moments, Reels. Each one: picture, name, length, play. Show only what exists.
3. **Moments:** about four photos and a link to the photo gallery.
4. **Share:** WhatsApp and Copy link; download of the films. Many families live abroad, so each shared page also shows our work to new people.
5. **Bottom:** Candid Cine Frame, Wellawatte, Colombo, and "Book your date" to https://www.candidcineframe.com/plan/ .
6. **Empty state:** "We are preparing your film", never a blank page.
7. **Studio side:** staff add a film by link, give it a name, a kind, a picture and an order, and can remove it. The owner must always be able to take off a film that was linked wrongly, and put it back.

## 3. What is already there: use it, don't build it twice
Code: https://github.com/candidcineframe/glo-studio (public; plain HTML, CSS and JavaScript, no build step; GitHub Pages shows `main` at https://candidcineframe.github.io/glo-studio/ ).

| File | What it is |
|---|---|
| `gallery.html` | The couple's photo gallery. **It already has a Film tab, for checking a film before it is finished:** it plays a Google Drive, YouTube or direct file link, the couple writes notes at a time, then "Send my notes" or "Approve film". One round of changes. Keep this |
| `gallery-admin.js` | Staff side, inside the management app (GLO Books): film upload or link, the notes, and notes added as markers to a Final Cut Pro project |
| `couple.html`, `couple.js`, `planner.css` | The couple's page and planner, opened with a link and a PIN |
| `ccf-look.css` | The shared look for every customer page. Start your page from it |
| `ccf.js` | The jobs. Steps for films: `vedit` edited, `vpreview` preview sent, `vfinal` corrections done, `vdelivered` delivered. The link of a step is in `job.steps.<step>.link` |
| `tests/one-look-demo`, `tests/ui/one-look.js` | Test copy with made-up customers, and its test |

`ccf-look.css` and the new gallery look are live in `main` since 28 Dec 2026: branch from `main`.

So there are two things, and they should stay two: **the Film tab = check and correct**, **your page = the finished films, to watch and share.**

### Database
Supabase project `glo-studio` (reference `ajwmbvwpyaojattengty`). The public address and public key are in `config.js`; no other key belongs in a page.
- `gallery`: one per couple. `id` = the long secret code in the link, `job_id`, `title`, `data` (settings), `state` (what the couple has sent).
- `gallery_item`: `kind` is `photo`, `album` or `video`. For a film: `name`, `section`, `url` (Drive, YouTube) or `path` (file in the public store `gallery`), `thumb`, `sort`. On 28 December there were no `video` rows yet.
- `gallery_pick`, `gallery_note`: hearts and notes. `docs`, path `co/ccf/jobs/j<number>`: the job.
- Function `gallery_open(p_g)` gives a link everything in its gallery, films included. **A first version can work with it without changing the database:** `section` = the kind of film, `thumb` = its picture, and for example `data.films` = settings such as "finished films are open". Everyone with the link can read `data`: put nothing private there.
- `couple_open` gives the couple's page only the photo parts of a gallery. To show "Your films" with a count there, the function must be changed: owner's yes first.
- The SQL is in `setup-gallery.sql`, `setup-couple.sql`, `setup-planner.sql`.

## 4. How the pages work together
- Suggested address: `films.html?g=<gallery id>`, the same secret code as the photo gallery, so one couple has one code.
- **Couple's page to films:** a "Your films" row beside "Photos" (`photos()` in `couple.js`), and a button at the top after the wedding. Today the step links `vpreview` and `vdelivered` show there. `gallery.html?g=…&tab=video` opens the Film tab.
- **Photo gallery to films and back:** a link on each when the other has something to show.
- **Back to "Our wedding":** the couple's page writes `localStorage` `ccf-home-<gallery id>` = the couple's code. Show the way back only when it is there (copy `home()` in `gallery.html`). A shared link must never give away the couple's page, their payments or their PIN.
- Our own pages open in the same window; Drive, YouTube and maps in a new one.
- **Links already sent to couples must keep working.**

## 5. Look: "Dusty blue and linen" (owner's choice, 20 December 2026)
The old maroon and gold drawing is replaced by this, because all customer pages must look alike. **No black page, no dark version.** A film's own picture may of course be dark.

| Use | Colour |
|---|---|
| Page / boxes | linen `#F6F1EA` / `#FFFDFA` |
| Top band | pale blue `#E7EDF2`, round corners 26px at the bottom |
| Main button | blue `#5F7A8F`, white words, corners 15px, 50px high |
| Links / strong band | `#4F687C` / `#46596A` |
| Words / quiet words | `#33414E` / `#66707A` |
| Lines, fills, sand | `#E3DBCE`, `#EDE6DB`, `#DCCDB6` |
| Small gold words / done / problem | `#7D6741` / `#2E7D5B` / `#A8433A` |

- Letters: **Playfair Display** 500 for headings, **Karla** 400, 600, 700 for the rest (Google Fonts). 17px for reading, nothing under 13px.
- Logo: the full black logo, 84px high, on the left: https://candidcineframe.github.io/glo-studio/assets/ccf-logo.png . White version, only on a dark picture: `assets/ccf-logo-white.png`. Never recolour, stretch or redraw it; never the camera alone except as an app icon.
- A thin drawing of leaves on the right of the top band (`SPRIG` in `gallery.html`). Line icons, no emojis.
- The project "CCF Client link" looks after these colour values. Don't change them; ask the owner.

## 6. The owner's rules
From the owner's app playbook (Google Doc "Gopal's app playbook"; ask Vasanth to share it and **read it before you build**, and check against it again before going live):
- **Design first, then build.** Show the owner a picture or test copy before the real thing.
- **Test copy first, made-up customers only.** No real names, faces, PINs or phone numbers in a test copy, file, commit or example.
- **Going live needs the owner's own clear yes**, each time. So does every change to the live database, anything that costs money, anything public, and any message to a customer. One yes covers only what was asked.
- Every button works, nothing overlaps, nothing is cut off. Phone first: check 360, 390, 820 and 1280 wide. Buttons at least 44px. Status always in words.
- Pages without sign-in read and save only through server functions that check the secret code. PINs are checked on the server only.
- New optional parts start switched off; only the owner switches them on.
- The owner can always undo or remove. Removed things are kept as history.
- Free first: no paid service or paid AI without a yes.
- AI writes drafts, a person confirms.
- Leave other projects alone: the same database also serves the online store, AI Studio and the project board.

**Names and language**
- Always "Candid Cine Frame", three words. Never GLO names, logos or colours here, and nothing of Candid Cine Frame on a GLO page.
- English and Tamil only in the management app, **no Sinhala**. The photo gallery is English only today. Get Tamil read by a person before it goes live.
- Plain, warm, short words for couples. No technical words.

**How a change goes live**
1. Read `CLAUDE.md`, `HANDOVER.md`, `RULES.md` and the end of `CHANGELOG.md` in the repo.
2. Work on your own branch. Never push to `main` directly. Another Claude works in the same repo: take in `main` before you finish, and change shared files (`couple.js`, `gallery.html`) as little as possible.
3. Test with made-up data. Run `tests/ui/one-look.js` and add your page to it.
4. Show the test copy to the owner. Wait for the yes.
5. Save the present version: `git push origin origin/main:refs/heads/backup-YYYY-MM-DD-before-films`.
6. Database script first, if any: the owner pastes it into the Supabase SQL editor (empty the box first). Run the Supabase security check after it.
7. Raise the `?v=` of changed files, run `./bump.sh`, add a line to `CHANGELOG.md`, update `HANDOVER.md`, open a pull request, merge. **Merging to `main` is live in about a minute.**
8. Check on the live address, phone and computer, then tell the owner how to go back.
9. Update card 20 on the owner's project board.

## 7. Good to know about films
- The owner's plan was Drive or unlisted YouTube links, not our own storage, to keep the cost low. The account has been on Supabase Pro since 21 December 2026, so short films in our own store are possible, but a full wedding film is large: ask before choosing that.
- A Drive film plays in Google's own frame: the page can't read its time, start or stop it. YouTube can. Drive also needs "Anyone with the link", and can refuse a file that is watched or downloaded very often.
- Phones don't start a film with sound by themselves: always a play button.
- Film and album take about 60 days after the wedding; one round of film corrections.
- Card 22 on the board (CCF Video Manager) is a different thing: the studio's own program for cards, copies and editing.

## 8. Not decided yet: ask the owner, one at a time
1. Where do the finished films play from: Google Drive, unlisted YouTube, or our own store?
2. May families download the films, and in which quality? For how long does the page stay open?
3. Does the page open with the link alone (easy to share), or with the couple's PIN? Suggestion: link alone, as for the photo gallery.
4. Address: on candidcineframe.github.io like the gallery, or on www.candidcineframe.com?
5. Which films does each package include, and their names?
6. A small emblem with the couple's initials: yes or no?
7. Tamil on this page?
8. Do GLO DIGITAL's customers need a video gallery as well? If yes: own page, own logo, white, cream and gold.
9. Music rights when a family posts the film.

## 9. Start here
1. Ask Vasanth to connect GitHub (`candidcineframe`) and, for reading the database, Supabase.
2. Read section 6, then the files in section 3.
3. Make a test copy of the page with a made-up couple, in the look of section 5, with Drive and YouTube both tried.
4. Show it, ask question 1, and go on from there.
