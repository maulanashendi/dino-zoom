# usage: uv run --with pillow python tools/crop.py in.png out.png x,y,w,h [scale]
import sys
from PIL import Image
x, y, w, h = map(int, sys.argv[3].split(','))
s = float(sys.argv[4]) if len(sys.argv) > 4 else 1
im = Image.open(sys.argv[1]).crop((x, y, x + w, y + h))
if s != 1: im = im.resize((int(w * s), int(h * s)), Image.LANCZOS)
im.save(sys.argv[2])
