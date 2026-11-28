"""Relabel a figure: erase wrong text with inpainting, then typeset exact text.

Every word on the output is drawn from a real font, so nothing can warp.
Usage: python3 -I scripts/relabel-figure.py docs/figures/<name>.labels.json docs/figures/<name>.art.jpg out.png
The art is Everett's; every word comes from the labels file, typeset in Roboto.
spec: {"erase": [[x0,y0,x1,y1], ...],
       "text":  [{"t": str, "xy": [x,y], "size": int, "color": [r,g,b],
                  "wght": int, "wdth": int, "track": int}, ...]}
"""
import json
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

from pathlib import Path

# Fonts ship beside the labels (docs/figures/fonts) so the result is the same on every machine.
FONTS = Path(__file__).resolve().parent.parent / "docs" / "figures" / "fonts"
FONT = str(FONTS / "Roboto-wdth-wght.ttf")
FALLBACK = str(FONTS / "DejaVuSans.ttf")
FALLBACK_CHARS = {"→"}
SCALE = 2  # draw at 2x then downsample, for clean edges


def font(size, wght, wdth):
    f = ImageFont.truetype(FONT, size * SCALE)
    f.set_variation_by_axes([wght, wdth])
    return f


def main(spec_path, src, dst):
    spec = json.load(open(spec_path))
    img = cv2.imread(src)
    if img is None:
        raise SystemExit(f"cannot read {src}")
    mask = np.zeros(img.shape[:2], np.uint8)
    for x0, y0, x1, y1 in spec["erase"]:
        mask[max(0, y0 - 3):y1 + 3, max(0, x0 - 3):x1 + 3] = 255
    clean = cv2.inpaint(img, mask, 6, cv2.INPAINT_TELEA)
    base = Image.fromarray(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB))
    big = base.resize((base.width * SCALE, base.height * SCALE), Image.Resampling.LANCZOS)
    d = ImageDraw.Draw(big)
    for item in spec["text"]:
        f = font(item["size"], item.get("wght", 400), item.get("wdth", 100))
        x, y = item["xy"]
        x, y = x * SCALE, y * SCALE
        track = item.get("track", 0) * SCALE
        col = tuple(item["color"])
        # Roboto has no arrow glyph; draw those characters from DejaVu so they never fall to a box.
        if track or any(ch in FALLBACK_CHARS for ch in item["t"]):
            fb = ImageFont.truetype(FALLBACK, item["size"] * SCALE)
            for ch in item["t"]:
                g = fb if ch in FALLBACK_CHARS else f
                d.text((x, y + (item["size"] * SCALE * 0.12 if g is fb else 0)), ch, font=g, fill=col)
                x += d.textlength(ch, font=g) + track
        else:
            d.text((x, y), item["t"], font=f, fill=col)
    out = big.resize(base.size, Image.Resampling.LANCZOS)
    out.save(dst)
    print("wrote", dst, out.size)


if __name__ == "__main__":
    main(*sys.argv[1:4])
