#!/bin/sh
# New build stamp for the "new version available" banner. Usage: ./bump.sh  (then commit + push)
B=$(TZ=Asia/Colombo date +%Y%m%d%H%M)
sed -i "s/window.APP_BUILD=\"[^\"]*\"/window.APP_BUILD=\"$B\"/" index.html
printf '{"build":"%s"}\n' "$B" > version.json
echo "$B"
