# How a camera move reads between frames, measured on the rendered PNGs (no engine knowledge):
# per frame pair, the best zoom about a point + shift that maps frame i onto i+1 (log-scale per frame),
# what is left after that (residual: a pop, a cut, a wipe), and the mean luma (a black frame).
#   uv run --with numpy --with pillow python3 tools/flow.py <dir of f*.png> [--fps 24] [--t0 7.5]
import sys, glob, numpy as np
from PIL import Image
args = sys.argv[1:]; d = args[0]
opt = lambda k, v: float(args[args.index(k) + 1]) if k in args else v
fps, t0 = opt('--fps', 24), opt('--t0', 0)
fr = sorted(glob.glob(d + '/f*.png'))
def load(p):
    im = Image.open(p).convert('L'); w, h = im.size
    return np.asarray(im.resize((w // 4, h // 4), Image.BILINEAR), dtype=np.float32)
def warp(a, s, dx, dy):
    # sample a at the points that map to each pixel of the next frame: x = cx + (X - cx) / s - dx
    h, w = a.shape; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); cx, cy = w / 2, h / 2
    x = cx + (X - cx) / s - dx; y = cy + (Y - cy) / s - dy
    ok = (x >= 0) & (x < w - 1) & (y >= 0) & (y < h - 1)
    xi, yi = np.clip(x.astype(int), 0, w - 2), np.clip(y.astype(int), 0, h - 2); fx, fy = x - xi, y - yi
    v = a[yi, xi] * (1 - fx) * (1 - fy) + a[yi, xi + 1] * fx * (1 - fy) + a[yi + 1, xi] * (1 - fx) * fy + a[yi + 1, xi + 1] * fx * fy
    return v, ok
prev = load(fr[0]); rows = []
for i in range(1, len(fr)):
    cur = load(fr[i]); best = None
    for s in np.exp(np.linspace(-0.04, 0.16, 21)):
        for dx in range(-6, 7, 2):
            for dy in range(-8, 9, 2):
                v, ok = warp(prev, s, dx, dy)
                if ok.mean() < 0.4: continue
                e = np.abs(v - cur)[ok].mean()
                if best is None or e < best[0]: best = (e, s, dx, dy)
    e, s, dx, dy = best
    rows.append((t0 + i / fps, np.log(s) * fps, dx * 4, dy * 4, e, cur.mean()))
    prev = cur
print(' t      zoom/s  dx  dy  resid  luma')
for r in rows: print(f'{r[0]:6.2f} {r[1]:7.2f} {r[2]:3.0f} {r[3]:3.0f} {r[4]:6.1f} {r[5]:5.0f}' + ('  <- dark' if r[5] < 40 else '') + ('  <- jump' if r[4] > 14 else ''))
z = np.array([r[1] for r in rows]); dz = np.abs(np.diff(z))
print(f'max zoom/s {z.max():.2f}, max change of zoom/s between frames {dz.max():.2f} at {rows[int(dz.argmax()) + 1][0]:.2f}, dark frames {sum(r[5] < 40 for r in rows)}, jumps {sum(r[4] > 14 for r in rows)}')
