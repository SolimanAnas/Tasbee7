# Cuts icons/home/source/home-icons-sheet.webp (5x5 grid) into icons/home/<name>.webp.
# Usage: python3 scripts/cut-home-icons.py icons/home/source/home-icons-sheet.webp icons/home
# Needs Pillow, NumPy and SciPy.
import sys, os
import numpy as np
from PIL import Image
import scipy.ndimage as nd

src, out = sys.argv[1], sys.argv[2]
names = ["radio", "audio", "tajweed", "takrar", "khatma",
         "ruqyah", "morning", "night", "hisn", "duaa",
         "salah", "sleeping", "masbaha", "thabat", "qibla",
         "video", "hadith", "nahw", "nawawi", "qudsi",
         "downloads", None, None, None, None]  # settings, achievements, prayer times, language: not cut (no home card)
SIZE = 256
im = np.array(Image.open(src).convert("RGBA"))
H, W = im.shape[:2]
A = im[..., 3]
S = W / 5

# The icons nearly touch, so each one is found as the opaque shapes whose centre
# falls in its cell (the z's of the bed, the radio waves and so on join their icon).
lab, n = nd.label(A > 20)
cells = {i: [] for i in range(25)}
for k in range(1, n + 1):
    m = lab == k
    if m.sum() < 300:
        continue  # stray specks
    cy, cx = nd.center_of_mass(m)
    cells[int(cy // S) * 5 + int(cx // S)].append(k)
boxes = {}
for i, ks in cells.items():
    core = np.isin(lab, ks)
    ys, xs = np.where(core)
    boxes[i] = (xs.min(), ys.min(), xs.max(), ys.max(), core)

# One square size for every icon (the largest icon plus a margin), so they keep
# their sizes relative to each other.
ext = max(max(b[2] - b[0], b[3] - b[1]) for b in boxes.values())
BOX = ext * 1.12
os.makedirs(out, exist_ok=True)
for i, name in enumerate(names):
    if name is None:
        continue
    x0, y0, x1, y1, core = boxes[i]
    region = nd.binary_dilation(core, iterations=6) & (A > 0)  # keep the soft edge
    icon = im.copy()
    icon[~region] = 0
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    pad = int(BOX)
    canvas = Image.new("RGBA", (W + 2 * pad, H + 2 * pad), (0, 0, 0, 0))
    canvas.paste(Image.fromarray(icon), (pad, pad))
    sq = canvas.crop((round(cx - BOX / 2 + pad), round(cy - BOX / 2 + pad),
                      round(cx + BOX / 2 + pad), round(cy + BOX / 2 + pad)))
    sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
    path = os.path.join(out, name + ".webp")
    sq.save(path, "WEBP", quality=92, method=6, alpha_quality=100)
    print(name, os.path.getsize(path))
