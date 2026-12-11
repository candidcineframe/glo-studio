# GLO Studio – notes for changes

- After every change: bump the `?v=` of the changed script in index.html, then run `./bump.sh` before committing. It sets the build stamp in index.html and version.json, so open apps show "New version available" and reload by themselves.
- Read HANDOVER.md first. After every change add a dated line to CHANGELOG.md (date · tool · what · why) and keep HANDOVER.md current. Before big changes, save a backup branch: `git push origin HEAD:refs/heads/backup-YYYY-MM-DD-note`.
