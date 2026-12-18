# A contact sheet of a run of frames: uv run --with pillow python3 tools/strip.py <dir> <first> <last> <step> <out.png> [cols] [w]
import sys
from PIL import Image
d, a, b, st, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
cols = int(sys.argv[6]) if len(sys.argv) > 6 else 6; w = int(sys.argv[7]) if len(sys.argv) > 7 else 320
fr = list(range(a, b + 1, st)); h = w * 9 // 16; rows = (len(fr) + cols - 1) // cols
S = Image.new('RGB', (cols * w, rows * h))
for i, f in enumerate(fr): S.paste(Image.open(f'{d}/f{f:05d}.png').convert('RGB').resize((w, h)), ((i % cols) * w, (i // cols) * h))
S.save(out)
