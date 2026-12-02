#!/usr/bin/env python3
"""Side-by-side QA sheet: our still next to the reference still for the same kind of scene, one pair per row.
  python3 tools/side_by_side.py out.jpg ours1.jpg ref1.jpg [label1] -- ours2.jpg ref2.jpg [label2] -- ...
Each image is scaled to 405x720 (9:16). Needs Pillow."""
import sys
from PIL import Image, ImageDraw

def main():
    out, rest = sys.argv[1], sys.argv[2:]
    groups, cur = [], []
    for a in rest + ['--']:
        if a == '--':
            if cur: groups.append(cur); cur = []
        else: cur.append(a)
    W, H = 405, 720
    sheet = Image.new('RGB', (W * 2 + 30, (H + 40) * len(groups)), (24, 24, 24))
    d = ImageDraw.Draw(sheet)
    for r, g in enumerate(groups):
        ours, ref = g[0], g[1]; label = g[2] if len(g) > 2 else ''
        y = r * (H + 40)
        d.text((8, y + 10), f'OURS  {label}', fill=(255, 220, 0)); d.text((W + 38, y + 10), 'REFERENCE', fill=(255, 220, 0))
        sheet.paste(Image.open(ours).convert('RGB').resize((W, H)), (0, y + 32))
        sheet.paste(Image.open(ref).convert('RGB').resize((W, H)), (W + 30, y + 32))
    sheet.save(out, quality=86); print(out)

if __name__ == '__main__':
    main()
