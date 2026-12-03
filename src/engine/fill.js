// Fills the empty wall with symbols, in a grid. Everything already in the scene (characters in
// all their poses, and backdrops' ink: not the paper of a room, which symbols may cover) is
// marked on a fine grid of the strip.
// The wall is divided into a coarse grid of spots, ROWS high and COLUMN wide, and each spot,
// in random order, gets a symbol centred on it, picked at random (all equally likely) from the
// symbols that fit there: clear of everything by GAP. A spot where none fits (a figure in the
// way) stays empty. Symbols hang at their normal size (baseScale), except that any too tall for
// a row is shrunk to fit inside it.
//
// Knobs: ROWS (rows of symbols up the wall), COLUMN (world units between columns), GAP (clear
// space kept around everything), GRID (world units per cell of the fine grid).
const ROWS = 6;
const COLUMN = 280;
const GAP = 0;
const GRID = 8;
const INK = 60; // how far from the paper colour (summed over r, g, b) a backdrop's pixel must be to count as ink

/**
 * Hang copies of `symbols` (wall drawings) in a grid over the scene's empty wall. `ink()` gives
 * each copy's ink colour. Returns the entities added; they're marked `filler` (their ids change
 * on every load, so dragging one isn't saved).
 */
export async function fillWithSymbols(scene, symbols, { ink } = {}) {
  const x0 = scene.content.x0, y0 = scene.world.y, width = scene.content.x1 - x0;
  const cols = Math.ceil(width / GRID), rows = Math.ceil(scene.world.h / GRID);
  const taken = new Uint8Array(cols * rows);
  for (const e of scene.entities) markEntity(e, taken, cols, rows, x0, y0, scene.paper);

  const rowH = scene.world.h / ROWS;
  const shapes = symbols.map(def => {
    const hull = def.characters[0].cutout.map(([x, y]) => [x - def.anchor[0], y - def.anchor[1]]);
    const reach = Math.max(...hull.map(([, y]) => Math.abs(y))); // furthest up or down from its middle
    return { def, hull, scale: Math.min(def.baseScale, rowH / 2 / reach) };
  });

  // spot centres: columns spread evenly across the strip, rows up the wall
  const n = Math.max(1, Math.floor(width / COLUMN));
  const spots = [];
  for (let c = 0; c < n; c++) for (let r = 0; r < ROWS; r++) {
    spots.push([x0 + (c + 0.5) * width / n, y0 + (r + 0.5) * rowH]);
  }
  spots.sort(() => Math.random() - 0.5);

  const added = [];
  for (const [cx, cy] of spots) {
    const room = distances(taken, cols, rows); // world units from each cell to the nearest taken one
    const fitting = shapes.filter(({ hull, scale }) => fits(hull, scale, cx, cy, room, cols, rows, x0, y0));
    if (!fitting.length) continue;
    const { def, hull, scale } = fitting[Math.floor(Math.random() * fitting.length)];
    forCells(hull, scale, cx, cy, cols, rows, x0, y0, i => { taken[i] = 1; });
    const [e] = await scene.loadDrawing(def, { at: [cx, cy], scale, ink: ink?.() });
    e.filler = true;
    added.push(e);
  }
  return added;
}

/** Mark the cells an entity's opaque pixels fall in, in every pose. */
function markEntity(e, taken, cols, rows, x0, y0, paper) {
  // a character's paper counts (it hides what's behind her); a backdrop's paper doesn't
  const inkOnly = !e.isCharacter;
  const c = Math.cos(e.rotation), s = Math.sin(e.rotation);
  for (const pose of e.poses) {
    const { width: w, height: h } = pose.source;
    const px = pose.source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const k = e.scale * pose.scale, [ax, ay] = pose.anchor;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (px[i + 3] < 40) continue;
        if (inkOnly && Math.abs(px[i] - paper[0]) + Math.abs(px[i + 1] - paper[1]) + Math.abs(px[i + 2] - paper[2]) < INK) continue;
        const lx = (x + 0.5 - ax) * k, ly = (y + 0.5 - ay) * k;
        const gx = Math.floor((e.x + c * lx - s * ly - x0) / GRID), gy = Math.floor((e.y + s * lx + c * ly - y0) / GRID);
        if (gx >= 0 && gx < cols && gy >= 0 && gy < rows) taken[gy * cols + gx] = 1;
      }
    }
  }
}

/**
 * Chamfer distance (world units) from every cell to the nearest taken cell. (The strip's edges
 * don't need a gap: symbols just mustn't cross them.)
 */
function distances(taken, cols, rows) {
  const d = new Float32Array(cols * rows);
  const a = GRID, b = GRID * Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = taken[i] ? 0 : Infinity;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const i = y * cols + x;
    if (x > 0) d[i] = Math.min(d[i], d[i - 1] + a);
    if (y > 0) {
      d[i] = Math.min(d[i], d[i - cols] + a);
      if (x > 0) d[i] = Math.min(d[i], d[i - cols - 1] + b);
      if (x < cols - 1) d[i] = Math.min(d[i], d[i - cols + 1] + b);
    }
  }
  for (let y = rows - 1; y >= 0; y--) for (let x = cols - 1; x >= 0; x--) {
    const i = y * cols + x;
    if (x < cols - 1) d[i] = Math.min(d[i], d[i + 1] + a);
    if (y < rows - 1) {
      d[i] = Math.min(d[i], d[i + cols] + a);
      if (x < cols - 1) d[i] = Math.min(d[i], d[i + cols + 1] + b);
      if (x > 0) d[i] = Math.min(d[i], d[i + cols - 1] + b);
    }
  }
  return d;
}

/** Does a symbol's outline at `scale`, centred at (cx, cy), keep GAP clear of everything? */
function fits(hull, scale, cx, cy, room, cols, rows, x0, y0) {
  let ok = true;
  const inside = forCells(hull, scale, cx, cy, cols, rows, x0, y0, i => { if (room[i] <= GAP) ok = false; });
  return ok && inside;
}

/** Call fn(cell) for every cell whose centre is inside the outline; false if it leaves the strip. */
function forCells(hull, scale, cx, cy, cols, rows, x0, y0, fn) {
  const poly = hull.map(([x, y]) => [(cx + x * scale - x0) / GRID, (cy + y * scale - y0) / GRID]);
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
  const gx0 = Math.floor(Math.min(...xs)), gx1 = Math.ceil(Math.max(...xs));
  const gy0 = Math.floor(Math.min(...ys)), gy1 = Math.ceil(Math.max(...ys));
  if (gx0 < 0 || gy0 < 0 || gx1 > cols || gy1 > rows) return false;
  for (let gy = gy0; gy < gy1; gy++) for (let gx = gx0; gx < gx1; gx++) {
    const x = gx + 0.5, y = gy + 0.5;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    if (inside) fn(gy * cols + gx);
  }
  return true;
}
