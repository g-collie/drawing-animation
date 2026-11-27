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
 * Recolour a two-colour drawing in place. Each pixel's position between the drawing's own
 * paper and ink becomes the same position between `to.paper` and `to.ink`, so antialiased
 * edges stay smooth. Transparent pixels are left alone.
 */
export function recolor(canvas, from, to) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = data.data;
  const [pr, pg, pb] = from.paper, dr = from.ink[0] - pr, dg = from.ink[1] - pg, db = from.ink[2] - pb;
  const len2 = dr * dr + dg * dg + db * db;
  const [qr, qg, qb] = to.paper, er = to.ink[0] - qr, eg = to.ink[1] - qg, eb = to.ink[2] - qb;
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3] === 0) continue;
    let t = ((px[i] - pr) * dr + (px[i + 1] - pg) * dg + (px[i + 2] - pb) * db) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    px[i] = qr + er * t;
    px[i + 1] = qg + eg * t;
    px[i + 2] = qb + eb * t;
  }
  ctx.putImageData(data, 0, 0);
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
