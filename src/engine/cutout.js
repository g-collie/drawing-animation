// Splitting a drawing into layers: characters are cut out along a polygon, and the
// backdrop gets those regions filled with paper so a moving character never shows a
// static copy of itself underneath.

const images = new Map(); // src -> Promise<img>, so copies of a drawing share one download
export function loadImage(src) {
  if (!images.has(src)) images.set(src, new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src} (serve the folder over http, not file://)`));
    img.src = encodeURI(src);
  }));
  return images.get(src);
}

/** Paper colour of a drawing, sampled near its top-left corner, as [r, g, b]. */
export function samplePaper(img) {
  const c = document.createElement('canvas');
  c.width = c.height = 1;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 4, 4, 1, 1, 0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

/** The drawing as a canvas, scaled by `resolution` (big sources are worked on smaller). */
export function toCanvas(img, resolution = 1) {
  const c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * resolution);
  c.height = Math.round(img.naturalHeight * resolution);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/**
 * Recolour a flat-coloured drawing in place. `map` is [[fromRGB, toRGB | null], ...] with one
 * entry per colour in the drawing; a null target means transparent. Every pixel is read as a
 * blend between the two palette colours it lies closest to (so antialiased edges, like ink
 * fading into paper, stay smooth) and becomes the same blend of their targets.
 */
export function recolor(canvas, map) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const segs = [];
  for (let i = 0; i < map.length; i++) {
    for (let j = i + 1; j < map.length; j++) {
      const [a, ta] = map[i], [b, tb] = map[j];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      segs.push({ a, d, len2: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, ta, tb });
    }
  }
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    let best = null, bestT = 0, bestErr = Infinity;
    for (const g of segs) {
      const r = px[i] - g.a[0], gg = px[i + 1] - g.a[1], b = px[i + 2] - g.a[2];
      let t = (r * g.d[0] + gg * g.d[1] + b * g.d[2]) / g.len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const er = r - t * g.d[0], eg = gg - t * g.d[1], eb = b - t * g.d[2];
      const err = er * er + eg * eg + eb * eb;
      if (err < bestErr) { bestErr = err; best = g; bestT = t; }
    }
    const { ta, tb } = best;
    let rgb, alpha = px[i + 3];
    if (!ta && !tb) { alpha = 0; rgb = [0, 0, 0]; }
    else if (!ta) { rgb = tb; alpha *= bestT; }
    else if (!tb) { rgb = ta; alpha *= 1 - bestT; }
    else rgb = [0, 1, 2].map(c => ta[c] + (tb[c] - ta[c]) * bestT);
    px[i] = rgb[0]; px[i + 1] = rgb[1]; px[i + 2] = rgb[2]; px[i + 3] = alpha;
  }
  ctx.putImageData(data, 0, 0);
}

/** A copy of a canvas. */
export function copyCanvas(src) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}

export function bounds(poly, pad = 2) {
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  const x = Math.floor(Math.min(...xs)) - pad, y = Math.floor(Math.min(...ys)) - pad;
  return { x, y, w: Math.ceil(Math.max(...xs)) + pad - x, h: Math.ceil(Math.max(...ys)) + pad - y };
}

function tracePath(ctx, poly) {
  ctx.beginPath();
  poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

/** The part of `src` (a canvas) inside `poly`, on a transparent canvas, plus where it sat in the drawing. */
export function cutOut(src, poly) {
  const b = bounds(poly);
  const c = document.createElement('canvas');
  c.width = b.w;
  c.height = b.h;
  const ctx = c.getContext('2d');
  ctx.translate(-b.x, -b.y);
  tracePath(ctx, poly);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-in';
  ctx.drawImage(src, 0, 0);
  return { canvas: c, x: b.x, y: b.y };
}

/**
 * Copy of `src` (a canvas) with each polygon filled with paper. The fill is shrunk by `erode` px so
 * that, at rest, the cut-out character (drawn on top) covers the seam exactly.
 */
export function fillHoles(src, polys, paper, erode = 3) {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(src, 0, 0);
  if (!polys.length) return c;

  const m = document.createElement('canvas');
  m.width = c.width;
  m.height = c.height;
  const mctx = m.getContext('2d');
  mctx.fillStyle = `rgb(${paper.join(',')})`;
  for (const poly of polys) { tracePath(mctx, poly); mctx.fill(); }
  mctx.globalCompositeOperation = 'destination-out';
  mctx.lineWidth = erode * 2;
  mctx.lineJoin = 'round';
  for (const poly of polys) { tracePath(mctx, poly); mctx.stroke(); }

  ctx.drawImage(m, 0, 0);
  return c;
}

/**
 * Put the drawing's own paper colour back wherever it's enclosed by the figure's lines (so a
 * body keeps its paper-coloured tones), leaving the paper around the outside as recoloured.
 * `recoloured` and `original` are the same cutout after/before recolouring; `paper` is the
 * drawing's paper colour. Lines are thickened by `gap` px first so small breaks in the outline
 * don't let the outside leak in.
 *
 * Gaps between limbs (say, the space between her legs) are enclosed too, but they aren't body,
 * so they stay recoloured like the background. A region counts as such a gap when it's walled
 * in mostly by outline (`ink`, rather than one of the `fills`) and there's no background within
 * `reach` px of it, i.e. there's body on its far side all round. Body regions fail one test or
 * the other: halftone tones are walled in by fill dots, and a pale limb has background just
 * beyond its outline.
 */
export function keepEnclosedPaper(recoloured, original, paper, { gap = 3, reach = 12, ink = [0, 0, 0], fills = [] } = {}) {
  const w = original.width, h = original.height, n = w * h;
  const src = original.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const ctx = recoloured.getContext('2d', { willReadFrequently: true });
  const out = ctx.getImageData(0, 0, w, h);

  // lines: anything clearly not paper
  let wall = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const r = src[4 * i] - paper[0], g = src[4 * i + 1] - paper[1], b = src[4 * i + 2] - paper[2];
    wall[i] = src[4 * i + 3] > 0 && r * r + g * g + b * b > 3600 ? 1 : 0;
  }
  wall = dilate(wall, w, h, gap);

  // flood the outside from every transparent or edge pixel that isn't wall
  const outside = new Uint8Array(n), stack = [];
  const seed = i => { if (!outside[i] && (!wall[i] || src[4 * i + 3] === 0)) { outside[i] = 1; stack.push(i); } };
  for (let i = 0; i < n; i++) if (src[4 * i + 3] === 0) seed(i);
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    if (x > 0) seed(i - 1);
    if (x < w - 1) seed(i + 1);
    if (i >= w) seed(i - w);
    if (i < n - w) seed(i + w);
  }
  // Enclosed regions that are gaps between limbs join the outside.
  const label = new Int32Array(n).fill(-1);
  const nearOutside = dilate(outside, w, h, reach);
  const isLine = new Uint8Array(n); // 1: outline ink, 2: fill
  const d2 = (i, c) => (src[4 * i] - c[0]) ** 2 + (src[4 * i + 1] - c[1]) ** 2 + (src[4 * i + 2] - c[2]) ** 2;
  for (let i = 0; i < n; i++) {
    const r = src[4 * i] - paper[0], g = src[4 * i + 1] - paper[1], b = src[4 * i + 2] - paper[2];
    if (src[4 * i + 3] === 0 || r * r + g * g + b * b <= 3600) continue;
    isLine[i] = fills.every(f => d2(i, ink) < d2(i, f)) ? 1 : 2;
  }
  const ring = gap + 2;
  for (let start = 0, id = 0; start < n; start++) {
    if (outside[start] || wall[start] || label[start] >= 0) continue;
    const comp = [start];
    label[start] = id;
    let touchesOutside = false;
    for (let k = 0; k < comp.length; k++) {
      const i = comp[k], x = i % w;
      if (nearOutside[i]) touchesOutside = true;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
        if (j >= 0 && j < n && !outside[j] && !wall[j] && label[j] < 0) { label[j] = id; comp.push(j); }
      }
    }
    id++;
    if (touchesOutside) continue;
    let lineInk = 0, allInk = 0;
    for (const i of comp) {
      const x = i % w, y = (i - x) / w;
      for (let yy = Math.max(0, y - ring); yy <= Math.min(h - 1, y + ring); yy++) {
        for (let xx = Math.max(0, x - ring); xx <= Math.min(w - 1, x + ring); xx++) {
          const t = isLine[yy * w + xx];
          if (t) { allInk++; if (t === 1) lineInk++; }
        }
      }
    }
    if (allInk && lineInk / allInk > 0.6) for (const i of comp) outside[i] = 1;
  }

  // reach back across the thickening, up to the lines themselves
  const reachBack = dilate(outside, w, h, gap + 1);

  for (let i = 0; i < n; i++) {
    if (reachBack[i]) continue;
    out.data[4 * i] = src[4 * i]; out.data[4 * i + 1] = src[4 * i + 1];
    out.data[4 * i + 2] = src[4 * i + 2]; out.data[4 * i + 3] = src[4 * i + 3];
  }
  ctx.putImageData(out, 0, 0);
}

/** Square dilation of a 0/1 mask by r px (two 1-D passes). */
function dilate(mask, w, h, r) {
  const tmp = new Uint8Array(mask.length), res = new Uint8Array(mask.length);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0;
      for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r) && !v; k++) v = mask[y * w + k];
      tmp[y * w + x] = v;
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) {
      let v = 0;
      for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r) && !v; k++) v = tmp[k * w + x];
      res[y * w + x] = v;
    }
  }
  return res;
}
