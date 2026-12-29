#!/bin/sh
# Builds the download packages into dist/.
set -e
cd "$(dirname "$0")"
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' manifest.json)
files="manifest.json popup.html popup.css popup.js autopilot.js auto.js background.js links.js unlock.js sites.js icons LICENSE"
rm -rf dist && mkdir dist
zip -qr "dist/gate-skipper-$version-chromium.zip" $files
zip -qr "dist/gate-skipper-$version-firefox.xpi" $files
ls -l dist
