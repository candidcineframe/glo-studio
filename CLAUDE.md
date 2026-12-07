# GLO Studio – notes for changes

- After every change: bump the `?v=` of the changed script in index.html, then run `./bump.sh` before committing. It sets the build stamp in index.html and version.json, so open apps show "New version available" and reload by themselves.
