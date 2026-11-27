// Splitting a drawing into layers: characters are cut out along a polygon, and the
// backdrop gets those regions filled with paper so a moving character never shows a
// static copy of itself underneath.

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src} (serve the folder over http, not file://)`));
    img.src = encodeURI(src);
  });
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
