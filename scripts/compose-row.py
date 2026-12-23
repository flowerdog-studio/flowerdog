#!/usr/bin/env python3
"""Join pictures of one gallery row into a single full-width image: every tile
the same height, the site's gallery gap between them, corners rounded like
.fds-figure, white (page background) behind. Used where a Figma row mixes
widths that the gallery grid cannot show at one height.

  compose-row.py out.png a.jpg b.jpg c.jpg
"""
import sys
from PIL import Image, ImageDraw

W = 1920                 # output width
GAP = round(W * 16 / 816)   # gallery gap / content width at 1440
RADIUS = round(W * 30 / 816)  # radius M / content width at 1440

out, files = sys.argv[1], sys.argv[2:]
imgs = [Image.open(f).convert("RGB") for f in files]
ratios = [i.width / i.height for i in imgs]
h = round((W - GAP * (len(imgs) - 1)) / sum(ratios))
canvas = Image.new("RGB", (W, h), (255, 255, 255))
x = 0
for k, (im, r) in enumerate(zip(imgs, ratios)):
    w = W - x if k == len(imgs) - 1 else round(h * r)
    tile = im.resize((w, h), Image.LANCZOS)
    mask = Image.new("L", (w * 4, h * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), RADIUS * 4, fill=255)
    canvas.paste(tile, (x, 0), mask.resize((w, h), Image.LANCZOS))
    x += w + GAP
canvas.save(out)
print(out, canvas.size)
