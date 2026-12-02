#!/usr/bin/env python3
"""Print a wall-emblem entry for src/drawings/symbols.js from a black-ink symbol image.

    python tools/trace_symbol.py symbols/fish01\\ copy.jpg --height 400 --name Fish

Finds the ink (anything darker than --threshold, ignoring specks), draws a loose convex outline
around it (used for hovering and dragging), and takes the middle of the ink as the anchor (the
point `at` places). --height is the size it should hang at, in world units; baseScale and a
working resolution (big photos are worked on smaller) follow from it.
Needs opencv-python-headless and numpy.
"""
import argparse, os, re
import cv2
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('image')
ap.add_argument('--height', type=float, default=350, help='hanging height in world units')
ap.add_argument('--name', default=None)
ap.add_argument('--threshold', type=int, default=200, help='grey level below which a pixel is ink')
ap.add_argument('--sharpness', type=float, default=1.5, help='working px per world unit')
args = ap.parse_args()

im = cv2.imread(args.image, cv2.IMREAD_UNCHANGED)
if im is None:
    raise SystemExit(f'cannot read {args.image}')
if im.ndim == 3 and im.shape[2] == 4:  # transparent PNG: put it on white
    a = im[:, :, 3:4] / 255.0
    im = (im[:, :, :3] * a + 255 * (1 - a)).astype(np.uint8)
grey = im if im.ndim == 2 else cv2.cvtColor(im[:, :, :3], cv2.COLOR_BGR2GRAY)
h, w = grey.shape

ink = (grey < args.threshold).astype(np.uint8)
n, lab, stats, _ = cv2.connectedComponentsWithStats(ink)
keep = np.isin(lab, [i for i in range(1, n) if stats[i, cv2.CC_STAT_AREA] >= 30]).astype(np.uint8)
pad = max(6, int(max(h, w) * 0.01))
grown = cv2.dilate(keep, np.ones((2 * pad + 1, 2 * pad + 1), np.uint8))
pts = cv2.findNonZero(grown)
hull = cv2.approxPolyDP(cv2.convexHull(pts), max(h, w) * 0.006, True).reshape(-1, 2)
hull = np.clip(hull, 0, [w - 1, h - 1])
x, y, bw, bh = cv2.boundingRect(pts)

res = min(1.0, round(args.sharpness * args.height / bh / 0.05) * 0.05) or 0.05
src = os.path.relpath(args.image, os.path.join(os.path.dirname(__file__), '..'))
ident = re.sub(r'\W', '', os.path.splitext(os.path.basename(args.image))[0].replace(' copy', ''))
cut = ', '.join(f'[{int(a)}, {int(b)}]' for a, b in hull)
print(f"""  emblem({{
    id: '{ident}', src: '{src}', name: '{args.name or ident}', // {w} × {h}
    resolution: {res:g}, baseScale: {args.height / bh:.3f}, anchor: [{x + bw // 2}, {y + bh // 2}],
    cutout: [{cut}],
  }}),""")
