"""Trace cutout polygons around the figures in a drawing on a plain background.

Ink is anything far enough from the paper colour. It is dilated to close small gaps in the
outline, flood-filled from the border to find the outside, then eroded back so the polygon
keeps a small margin around the lines. Prints one polygon per figure (left to right) as JS
rows for a drawing file, and can write a preview with the polygons over the drawing.

With --figure-color, figures are found by their fill colour instead (for filled figures
tangled up with other ink, like composition03): pixels near that colour are closed, holes
filled, then grown by --outline px to take in the outline drawn around the fill.

Otherwise it only works when each figure stands alone on the paper. Drawings with other
objects touching the figure (like plantMum) need a hand-traced polygon.

    pip install opencv-python-headless numpy
    python tools/trace_cutout.py "figureDrawings/x.png" --gap 45 --margin 14 --preview /tmp/x.png
"""
import argparse

import cv2
import numpy as np

ap = argparse.ArgumentParser()
ap.add_argument('image')
ap.add_argument('--gap', type=int, default=45, help='px: outline gaps up to about 2x this get closed')
ap.add_argument('--margin', type=int, default=14, help='px of paper kept around the lines')
ap.add_argument('--threshold', type=float, default=60, help='colour distance from paper that counts as ink')
ap.add_argument('--simplify', type=float, default=8, help='px tolerance when simplifying the polygon')
ap.add_argument('--min-area', type=float, default=0.15, help='ignore shapes smaller than this fraction of the largest')
ap.add_argument('--figure-color', help='R,G,B fill colour of the figures; find them by colour instead of ink')
ap.add_argument('--outline', type=int, default=24, help='with --figure-color: px to grow the fill by to include its outline')
ap.add_argument('--preview', help='write a preview PNG here')
args = ap.parse_args()

bgr = cv2.imread(args.image)
rgb = bgr[:, :, ::-1].astype(np.int32)
paper = rgb[4, 4]
ink = (np.sqrt(((rgb - paper) ** 2).sum(-1)) > args.threshold).astype(np.uint8)
print('// paper', paper.tolist(), 'ink (median)', np.median(rgb[ink > 0], axis=0).astype(int).tolist())

disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
h, w = ink.shape


def fill_holes(mask):
    grown = mask * 255
    cv2.floodFill(grown, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 128)
    return (grown != 128).astype(np.uint8)


if args.figure_color:
    fill = np.array([int(v) for v in args.figure_color.split(',')])
    body = (np.sqrt(((rgb - fill) ** 2).sum(-1)) < args.threshold / 2).astype(np.uint8)
    body = cv2.morphologyEx(body, cv2.MORPH_OPEN, disk(3))           # drop specks
    body = cv2.morphologyEx(body, cv2.MORPH_CLOSE, disk(args.outline))  # bridge interior lines
    inside = cv2.dilate(fill_holes(body), disk(args.outline + args.margin // 2))
else:
    inside = fill_holes(cv2.dilate(ink, disk(args.gap)))
    inside = cv2.erode(inside, disk(max(1, args.gap - args.margin)))

contours, _ = cv2.findContours(inside, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
biggest = max(cv2.contourArea(c) for c in contours)
figures = [c for c in contours if cv2.contourArea(c) >= args.min_area * biggest]
figures.sort(key=lambda c: c[:, 0, 0].min())
polys = [cv2.approxPolyDP(c, args.simplify, True)[:, 0, :] for c in figures]
for n, poly in enumerate(polys):
    print(f'// figure {n + 1}: {len(poly)} points, bbox {poly.min(0).tolist()} – {poly.max(0).tolist()}')
    for i in range(0, len(poly), 8):
        print('      ' + ', '.join(f'[{x}, {y}]' for x, y in poly[i:i + 8]) + ',')

if args.preview:
    s = min(1.0, 1000 / max(h, w))
    vis = cv2.resize(bgr, None, fx=s, fy=s)
    cv2.polylines(vis, [(p * s).astype(np.int32) for p in polys], True, (60, 60, 255), 1)
    cv2.imwrite(args.preview, vis)
