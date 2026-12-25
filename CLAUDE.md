# GLO Books (repo glo-studio) – notes for changes

- After every change: bump the `?v=` of the changed script in index.html, then run `./bump.sh` before committing. It sets the build stamp in index.html and version.json, so open apps show "New version available" and reload by themselves.
- Read HANDOVER.md and RULES.md first. RULES.md lists the locked parts: those change only after the owner's yes in writing. After every change add a dated line to CHANGELOG.md (date · tool · what · why) and keep HANDOVER.md current. Before big changes, save a backup branch: `git push origin HEAD:refs/heads/backup-YYYY-MM-DD-note`.
- Work on a branch, open a pull request, test with made-up data (tests/), give the owner a zip or a test copy, and merge only after the owner's yes. Merging to `main` puts it live.
- Ask the owner before anything that costs money, makes something public, sends something to a customer or staff, deletes data, or changes the live database. One yes covers only what was asked.
- Leave other projects alone (R41): the database also holds the online store, the client portal, the project board and AI Studio. Read them if needed, change nothing of theirs. What they put on the database is written down in setup-live-extra.sql.
