# Cuts icons/home/source/home-icons-sheet.webp (5x5 grid) into icons/home/<name>.webp.
# Usage: python3 scripts/cut-home-icons.py icons/home/source/home-icons-sheet.webp icons/home
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
names = ["radio","audio","tajweed","takrar","khatma",
         "ruqyah","morning","night","hisn","duaa",
         "salah","sleeping","masbaha","thabat","qibla",
         "video","hadith","nahw","nawawi","qudsi",
         "downloads",None,None,None,None]  # settings, achievements, prayer times, language: not cut (no home card)
SIZE = 256
im = Image.open(src).convert("RGBA")
W = im.size[0]
BOX = 300 * W / 2048  # icon box, scaled to the sheet
S = W/5
os.makedirs(out, exist_ok=True)
for i, n in enumerate(names):
    if n is None:
        continue
    r, c = divmod(i, 5)
    x0, y0 = round(c*S), round(r*S)
    cell = im.crop((x0, y0, round((c+1)*S), round((r+1)*S)))
    bb = cell.getchannel("A").point(lambda v: 255 if v > 3 else 0).getbbox()
    cx, cy = x0 + (bb[0]+bb[2])/2, y0 + (bb[1]+bb[3])/2
    # crop a square of BOX centred on the icon; clear neighbours outside its cell
    canvas = Image.new("RGBA", im.size, (0,0,0,0))
    canvas.paste(cell, (x0, y0))
    sq = canvas.crop((round(cx-BOX/2), round(cy-BOX/2), round(cx+BOX/2), round(cy+BOX/2)))
    sq = sq.resize((SIZE, SIZE), Image.LANCZOS)
    sq.save(os.path.join(out, n + ".webp"), "WEBP", quality=92, method=6, alpha_quality=100)
    print(n, os.path.getsize(os.path.join(out, n + ".webp")))
