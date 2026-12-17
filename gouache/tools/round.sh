#!/bin/sh
# usage: tools/round.sh NN  -> shots/rNN.png + crops
set -e
cd "$(dirname "$0")/.."
node tools/shot.mjs lab.html --t ${T:-2} --out shots/r$1.png | tail -2
uv run -q --with pillow python - "$1" <<'PY'
import sys; from PIL import Image
n=sys.argv[1]; im=Image.open(f'shots/r{n}.png')
for k,b in {'row1':(0,80,1920,320),'row2':(0,345,1920,670),'row3':(0,715,1920,1195),'row4':(0,1245,1920,1960),'row5':(0,2010,1920,2335)}.items():
    im.crop(b).save(f'shots/r{n}_{k}.png')
PY
