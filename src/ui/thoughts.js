// Thought bubbles: now and then a character thinks something short, and it pops up in a little
// cloud above her head, with a trail of circles back to it, then fades. Her lines are the
// `thoughts` list in her drawing file; the bubble follows her `head` pin as it moves.
//
// A bubble never covers a character (or another bubble): it takes the first clear spot around
// her head, straight up first, then swinging round to the sides and further out, and keeps
// that spot relative to her head, moving it if anyone gets in the way. With nowhere clear, the thought is
// dropped, even one already showing. Trail circles that would land on a
// character are left out.
//
// Only characters on screen think, at most MAX_AT_ONCE at a time, and nobody thinks while
// paused (so ?still shows none). Bored characters think more often. The panel's "Hide
// thoughts" button turns them off.

const MAX_AT_ONCE = 2;
const FIRST = [3, 18];          // seconds before a character's first thought
const BETWEEN = [16, 38];       // seconds between one character's thoughts (at boredom 0.5)
const READ = [3.2, 0.055];      // a bubble stays up 3.2 s + this much per character of text
const POP = 0.4;                // seconds for the trail and bubble to pop up
const FADE = 0.7;               // seconds to fade away
const MAX_W = 190;              // css px of text before it wraps
const FONT = 15;                // css px
const RISE = 46;                // css px between the head and the nearest edge of the bubble
const MARGIN = 8;               // css px kept clear between a bubble and any character

const rand = ([a, b]) => a + Math.random() * (b - a);
const clamp01 = x => Math.max(0, Math.min(1, x));
const easeOutBack = x => { const c = 1.7; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };

export function setupThoughts(scene) {
  const minds = new Map(); // entity -> { next, deck, bubble }

  const track = e => {
    if (!e.thoughts?.length) return;
    minds.set(e, { next: rand(FIRST), deck: [], bubble: null });
  };
  scene.characters.forEach(track);
  scene.onAdd(track);

  // Her head in world units right now, following the warp; null in a pose with no head pin.
  const head = e => {
    const { pose, squash } = e.layers().reduce((a, b) => (b.alpha > a.alpha ? b : a));
    const i = pose.pins.findIndex(p => p.name === 'head');
    if (i < 0) return null;
    const [dx, dy] = pose.offsets[i];
    return e.toWorld(pose.pins[i].at[0] + dx, pose.pins[i].at[1] + dy, pose, squash);
  };

  // Next line, shuffled so she doesn't repeat herself until she's said them all.
  const nextThought = mind => {
    if (!mind.deck.length) mind.deck = [...mind.e.thoughts].sort(() => Math.random() - 0.5);
    return mind.deck.pop();
  };
  const interval = e => rand(BETWEEN) * (e.mood.boredom !== undefined ? 1.4 - 0.8 * e.mood.boredom : 1);

  scene.onFrame(real => {
    const dt = scene.paused ? 0 : real * scene.speed;
    const active = [...minds.values()].filter(m => m.bubble).length;
    let room = MAX_AT_ONCE - active;
    for (const [e, mind] of minds) {
      mind.e = e;
      const b = mind.bubble;
      if (b) {
        b.t += dt;
        const at = head(e);
        if (at) b.at = at; // keep the last place if her head disappears (Rosa's script)
        if (b.t >= b.life || !scene.showThoughts) { mind.bubble = null; mind.next = interval(e); }
        continue;
      }
      if ((mind.next -= dt) > 0) continue;
      const at = scene.showThoughts && room > 0 && scene.isVisible(e, 0) && !scene.dragging ? head(e) : null;
      if (!at) { mind.next = rand([2, 5]); continue; } // try again shortly
      const text = nextThought(mind);
      mind.bubble = { text, at, t: 0, life: READ[0] + READ[1] * text.length, seed: Math.random() * 100 };
      room--;
    }
  });

  scene.onOverlay((ctx, cam) => {
    const bubbles = [...minds.values()].map(m => m.bubble).filter(Boolean);
    if (!bubbles.length) return;
    const dpr = window.devicePixelRatio || 1;
    const { width: W, height: H } = ctx.canvas;
    const shapes = outlines(scene, cam);
    const taken = []; // boxes of bubbles already placed this frame
    for (const b of bubbles) {
      const hx = b.at[0] * cam.scale + cam.x, hy = b.at[1] * cam.scale + cam.y;
      if (hx < 0 || hx > W || hy < 0 || hy > H) continue; // her head is off screen
      if (!b.size) b.size = measure(ctx, b.text, dpr);
      const boxAt = ([dx, dy]) => box(hx + dx, hy + dy, b.size, MARGIN * dpr);
      const clear = off => {
        const r = boxAt(off);
        return r.x0 >= 0 && r.x1 <= W && r.y0 >= 0 && r.y1 <= H && !taken.some(t => overlaps(r, t)) && !shapes.some(sh => hitsShape(r, sh));
      };
      {
        // checked every frame: characters move, turn and get dragged into the way
        if (!b.place || !clear(b.place)) {
          const spot = spots(b.size, hx < W / 2 ? 1 : -1, dpr).find(clear);
          if (spot) b.place = spot;
          // nowhere clear: the thought goes (rather than sit on anyone)
          else { b.life = 0; continue; }
        }
      }
      taken.push(boxAt(b.place));
      drawBubble(ctx, b, hx, hy, hx + b.place[0], hy + b.place[1], dpr, scene.paper, scene.ink, shapes);
    }
  });
}

/** Every visible figure's cutout outline on screen (device px), with its bounding box. Symbols on
 * the wall don't count: thoughts may cover them. */
function outlines(scene, cam) {
  const shapes = [];
  for (const e of scene.characters) {
    if (e.wall || !scene.isVisible(e, 0)) continue;
    for (const { pose, squash, alpha } of e.layers()) {
      if (!pose.outline || alpha < 0.05) continue;
      const poly = pose.outline.map(([x, y]) => {
        const [wx, wy] = e.toWorld(x, y, pose, squash);
        return [wx * cam.scale + cam.x, wy * cam.scale + cam.y];
      });
      const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
      shapes.push({ poly, box: { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) } });
    }
  }
  return shapes;
}

/** Where a bubble could go, relative to the head, best first: up, then round to the sides, then further out. */
function spots({ w, h }, side, dpr) {
  const out = [];
  [1, 1.7, 2.6, 3.8, 5.2].forEach((k, ki) => {
    for (let a = 0; a <= 180; a += 20) {
      for (const sgn of a ? [side, -side] : [1]) {
        const t = sgn * a * Math.PI / 180, ux = Math.sin(t), uy = -Math.cos(t);
        const reach = RISE * dpr * k + Math.hypot(w * ux, h * uy); // to the bubble's centre
        out.push({ cost: a / 20 + ki * 2.5 + (sgn === side ? 0 : 0.5), off: [ux * reach, uy * reach] });
      }
    }
  });
  return out.sort((p, q) => p.cost - q.cost).map(p => p.off);
}

const box = (cx, cy, { w, h }, pad = 0) => ({ x0: cx - w - pad, x1: cx + w + pad, y0: cy - h - pad, y1: cy + h + pad });
const overlaps = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
const inside = (r, [x, y]) => x > r.x0 && x < r.x1 && y > r.y0 && y < r.y1;

function inPoly(poly, [x, y]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Does a segment cross a box? (Liang–Barsky clipping) */
function segmentHits(r, [x0, y0], [x1, y1]) {
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  for (const [p, q] of [[-dx, x0 - r.x0], [dx, r.x1 - x0], [-dy, y0 - r.y0], [dy, r.y1 - y0]]) {
    if (p === 0) { if (q < 0) return false; continue; }
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}

/** Does a box touch a character's outline (crossing it, inside it, or around it)? */
function hitsShape(r, { poly, box: b }) {
  if (!overlaps(r, b)) return false;
  if (inPoly(poly, [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2])) return true;
  return poly.some((p, i) => inside(r, p) || segmentHits(r, p, poly[(i + 1) % poly.length]));
}

/** Text lines and the cloud's size for a thought: half-width/height `w`, `h` include the bumps. */
function measure(ctx, text, dpr) {
  ctx.save();
  ctx.font = font(dpr);
  const lines = wrap(ctx, text, MAX_W * dpr);
  const lineH = FONT * 1.3 * dpr;
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  ctx.restore();
  const rx = tw / 2 + 20 * dpr, ry = Math.max((lines.length * lineH) / 2 + 15 * dpr, rx * 0.45);
  const n = bumps(rx, ry, dpr), bump = (Math.PI * (rx + ry)) / n / 2 * 1.05;
  return { lines, lineH, rx, ry, w: rx + bump, h: ry + bump };
}

const font = dpr => `italic ${FONT * dpr}px Georgia, "Iowan Old Style", "Times New Roman", serif`;
const bumps = (rx, ry, dpr) => Math.max(7, Math.round((Math.PI * (rx + ry)) / (52 * dpr)));

function wrap(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const tryLine = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(tryLine).width > maxW) { lines.push(line); line = word; } else line = tryLine;
  }
  lines.push(line);
  return lines;
}

function drawBubble(ctx, b, hx, hy, cx, cy, dpr, paper, ink, shapes) {
  const { lines, lineH, rx, ry } = b.size;
  ctx.save();
  ctx.font = font(dpr);

  // timing: trail circles pop up one by one, then the bubble; everything fades at the end
  const fade = clamp01((b.life - b.t) / FADE);
  ctx.globalAlpha = fade;
  ctx.lineWidth = 1.6 * dpr;
  ctx.strokeStyle = `rgb(${ink.join(',')})`;
  ctx.fillStyle = `rgb(${paper.join(',')})`;

  // trail: three circles from her head toward the bubble's nearest edge, skipping any that
  // would sit on a character
  const dx = hx - cx, dy = hy - cy, len = Math.hypot(dx / rx, dy / ry) || 1;
  const ex = cx + dx / len, ey = cy + dy / len;
  [[0.2, 3], [0.45, 4.5], [0.72, 6.5]].forEach(([f, r], i) => {
    const s = easeOutBack(clamp01((b.t - i * 0.08) / 0.18));
    const p = [hx + (ex - hx) * f, hy + (ey - hy) * f];
    if (s <= 0 || shapes.some(sh => inside(sh.box, p) && inPoly(sh.poly, p))) return;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r * dpr * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });

  const pop = easeOutBack(clamp01((b.t - 0.22) / (POP - 0.1)));
  if (pop > 0) {
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    cloud(ctx, rx, ry, dpr, b.seed);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgb(${ink.join(',')})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * lineH));
  }
  ctx.restore();
}

/** A cloud outline around an ellipse: a ring of round bumps, a little uneven like a drawn one. */
function cloud(ctx, rx, ry, dpr, seed) {
  const n = bumps(rx, ry, dpr);
  const jit = i => 1 + 0.06 * Math.sin(seed + i * 2.7);
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * rx * jit(i), Math.sin(a) * ry * jit(i)];
  });
  ctx.beginPath();
  pts.forEach(([x0, y0], i) => {
    // a half-circle bump from this point to the next, bulging outward
    const [x1, y1] = pts[(i + 1) % n];
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    ctx.arc(mx, my, Math.hypot(x1 - x0, y1 - y0) / 2 * 1.05, Math.atan2(y0 - my, x0 - mx), Math.atan2(y1 - my, x1 - mx));
  });
  ctx.closePath();
}
