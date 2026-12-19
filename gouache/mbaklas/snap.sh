#!/bin/sh
# snap.sh <scene> <lt,lt,...> [w h]  -> out/snap/<scene>-N.png (+ sheet); a scene's local times on the GPU
cd "$(dirname "$0")/.." || exit 1
S=$1; LT=$2; W=${3:-1280}; H=${4:-720}
T=$(node -e "const tl=require('./mbaklas/timeline.json');const s=tl.scenes.find(x=>x.id==='$S');console.log('$LT'.split(',').map(l=>(s.start+ +l).toFixed(3)).join(','))")
mkdir -p mbaklas/out/snap
node tools/film.mjs mbaklas/film.html --gpu --w $W --h $H --times $T --out mbaklas/out/snap/$S --sheet mbaklas/out/snap/$S-sheet.png --cols 3 2>&1 | tail -4
