"""Trace a cutout polygon around a figure drawn on a plain background.

Ink is anything far enough from the paper colour. It is dilated to close small gaps in the
outline, flood-filled from the border to find the outside, then eroded back so the polygon
keeps a small margin around the lines. Prints the polygon as JS rows for a drawing file and
writes a preview with the polygon over the drawing.

Only works when the figure stands alone on the paper. Drawings with other objects touching
the figure (like plantMum) need a hand-traced polygon.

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
ap.add_argument('--preview', help='write a preview PNG here')
args = ap.parse_args()

bgr = cv2.imread(args.image)
rgb = bgr[:, :, ::-1].astype(np.int32)
paper = rgb[4, 4]
ink = (np.sqrt(((rgb - paper) ** 2).sum(-1)) > args.threshold).astype(np.uint8)
print('// paper', paper.tolist(), 'ink (median)', np.median(rgb[ink > 0], axis=0).astype(int).tolist())

disk = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))
grown = cv2.dilate(ink, disk(args.gap)) * 255
h, w = ink.shape
cv2.floodFill(grown, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 128)
inside = (grown != 128).astype(np.uint8)
inside = cv2.erode(inside, disk(max(1, args.gap - args.margin)))

contours, _ = cv2.findContours(inside, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
poly = cv2.approxPolyDP(max(contours, key=cv2.contourArea), args.simplify, True)[:, 0, :]
print(f'// {len(poly)} points, bbox {poly.min(0).tolist()} – {poly.max(0).tolist()}')
for i in range(0, len(poly), 8):
    print('      ' + ', '.join(f'[{x}, {y}]' for x, y in poly[i:i + 8]) + ',')

if args.preview:
    s = min(1.0, 1000 / max(h, w))
    vis = cv2.resize(bgr, None, fx=s, fy=s)
    cv2.polylines(vis, [(poly * s).astype(np.int32)], True, (60, 60, 255), 1)
    cv2.imwrite(args.preview, vis)
