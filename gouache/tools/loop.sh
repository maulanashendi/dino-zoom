#!/usr/bin/env bash
# One judged round of the horror film: contact sheet, the hop and the take at 12 fps, motion numbers.
#   tools/loop.sh <dir>
set -euo pipefail
cd "$(dirname "$0")/.."
D=${1:?dir}; mkdir -p "$D"
node tools/motion.mjs --json "$D/motion.json" --csv "$D/speed.csv" > /dev/null
node tools/film.mjs horror.html --w 800 --h 450 --from 0 --to 11.25 --fps 1.3333333 --out "$D/all" --sheet "$D/sheet.png" --cols 4 --sw 480
node tools/film.mjs horror.html --w 1600 --h 900 --from 6.3 --to 7.72 --fps 12 --crop 760,150,660,630 --out "$D/hop" --sheet "$D/hop.png" --cols 6 --sw 300
node tools/film.mjs horror.html --w 1600 --h 900 --from 4.1 --to 5.35 --fps 12 --crop 0,140,720,760 --out "$D/take" --sheet "$D/take.png" --cols 6 --sw 300
node tools/film.mjs horror.html --w 1600 --h 900 --from 7.2 --to 8.45 --fps 12 --crop 0,140,720,760 --out "$D/recoil" --sheet "$D/recoil.png" --cols 6 --sw 300
