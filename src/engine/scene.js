import { Renderer } from './renderer.js';
import { Entity } from './entity.js';
import { loadImage, samplePaper, toCanvas, recolor, copyCanvas, cutOut, fillHoles, bounds, keepEnclosedPaper } from './cutout.js';

// The shared space every character lives in: a long horizontal strip, viewed like a side-
// scrolling game. The camera always fits the strip's height (`world.y`, `world.h`) to the
// canvas and scrolls horizontally across everything that's been added. Owns the clock, the
// render loop and the camera. Off-screen entities keep their clocks running but skip
// deforming and drawing.

// Things on the wall (`wall: true` drawings) sit this far back in draw order: behind everyone
// on the floor, in front of an opaque room backdrop (-1e9). Among themselves, lower ones are in front.
const WALL_DEPTH = -1e6;

export class Scene {
  constructor(canvas, overlay, {
    world = { y: 0, h: 1460 }, paper = [247, 242, 221], ink = [27, 27, 27], margin = 80,
    perspective = { horizon: -700, middle: 1000 },
  } = {}) {
    this.renderer = new Renderer(canvas);
    this.overlay = overlay;
    this.world = { y: 0, ...world };
    this.margin = margin;               // world units of empty floor kept at each end
    // Floor perspective: a drawing standing at y = `middle` is drawn at its baseScale; one
    // standing further back (smaller y) shrinks toward the horizon, nearer ones grow.
    this.perspective = perspective;
    this.content = { x0: Infinity, x1: -Infinity };
    this.camX = this.camTarget = null;  // world x of the view's left edge
    this.view = { x0: 0, x1: 0, w: 0 };
    this.frameHooks = [];
    this.overlayHooks = [];
    this.showThoughts = true;
    this.paper = paper;
    this.ink = ink;
    this.entities = [];
    this.handles = new Map();
    this.speed = 1;
    this.paused = false;
    this.showPins = false;
    this.listeners = [];
  }

  add(entity) {
    // ids must be unique (positions are saved by id): a second copy of a drawing gets #2, ...
    for (let base = entity.id, n = 2; this.entities.some(o => o.id === entity.id); n++) entity.id = `${base}#${n}`;
    this.entities.push(entity);
    this.entities.sort((a, b) => a.depth - b.depth);
    for (const pose of entity.poses) this.handles.set(pose, this.renderer.prepare(pose.source, pose.mesh));
    if (entity.ground) entity.home = { x: entity.x, y: entity.y, scale: entity.scale, depth: entity.depth, ground: [...entity.ground] };
    this.computeBounds(entity);
    this.content.x0 = Math.min(this.content.x0, entity.bounds.x0);
    this.content.x1 = Math.max(this.content.x1, entity.bounds.x1);
    this.listeners.forEach(fn => fn(entity));
    return entity;
  }

  onAdd(fn) { this.listeners.push(fn); }

  /** Horizontal world extent of an entity across all its poses. */
  computeBounds(entity) {
    entity.bounds = { x0: Infinity, x1: -Infinity };
    for (const pose of entity.poses) {
      const { width: w, height: h } = pose.source;
      for (const [cx, cy] of [[0, 0], [w, 0], [0, h], [w, h]]) {
        const [x] = entity.toWorld(cx, cy, pose);
        entity.bounds.x0 = Math.min(entity.bounds.x0, x);
        entity.bounds.x1 = Math.max(entity.bounds.x1, x);
      }
    }
  }

  /**
   * Stand a character somewhere else: her ground point goes to (gx, gy). Her size follows the
   * floor perspective relative to where she was placed, and her draw order follows the new y.
   * A depth set by hand in main.js only applies at her placed spot (it was chosen for that
   * spot), so it comes back if she's moved home.
   */
  moveCharacter(e, gx, gy) {
    const h = e.home;
    if (!h) return;
    gy = Math.min(this.world.y + this.world.h, Math.max(this.world.y, gy));
    const f = e.wall ? 1 : this.perspectiveScale(gy) / this.perspectiveScale(h.ground[1]);
    e.scale = h.scale * f;
    e.x = gx + (h.x - h.ground[0]) * f;
    e.y = gy + (h.y - h.ground[1]) * f;
    e.ground = [gx, gy];
    e.moved = Math.hypot(gx - h.ground[0], gy - h.ground[1]) > 0.5;
    e.depth = e.moved || e.placement?.manualDepth === undefined ? gy + (e.wall ? WALL_DEPTH : 0) : h.depth;
    this.entities.sort((a, b) => a.depth - b.depth);
    this.computeBounds(e);
    // While she's being dragged the scroll limits stay put; otherwise moving the outermost
    // character would shove the camera around under the cursor.
    if (!this.dragging) this.updateContent();
  }

  /** Recompute the scrollable extent from every entity's bounds. */
  updateContent() {
    this.content = { x0: Infinity, x1: -Infinity };
    for (const o of this.entities) {
      this.content.x0 = Math.min(this.content.x0, o.bounds.x0);
      this.content.x1 = Math.max(this.content.x1, o.bounds.x1);
    }
  }

  /** Put a moved character back where her drawing's placement puts her. */
  resetCharacter(e) { if (e.home) this.moveCharacter(e, ...e.home.ground); }

  /** Called every frame with real (unscaled, unpaused) seconds. */
  onFrame(fn) { this.frameHooks.push(fn); }

  /** Called every frame to draw on the 2D overlay: fn(ctx, cam), in device px. */
  onOverlay(fn) { this.overlayHooks.push(fn); }

  /** Scroll the camera by `dx` world units (eased). `immediate` skips the easing, for drags. */
  scrollBy(dx, immediate = false) {
    if (this.camX === null) return;
    this.camTarget = this.clampCam(this.camTarget + dx);
    if (immediate) this.camX = this.camTarget;
  }

  clampCam(x) {
    const lo = this.content.x0 - this.margin, hi = this.content.x1 + this.margin - this.view.w;
    return hi < lo ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, x));
  }

  /** How far the view can still scroll each way, in world units. */
  get scrollRoom() {
    return {
      left: this.camX - (this.content.x0 - this.margin),
      right: this.content.x1 + this.margin - (this.camX + this.view.w),
    };
  }

  /** Perspective factor for something standing on the floor at world y. */
  perspectiveScale(groundY) {
    const { horizon, middle } = this.perspective;
    return Math.max(0.05, (groundY - horizon) / (middle - horizon));
  }

  /** The nearest character under a point given in CSS px relative to the canvas, or null. */
  characterAt(cssX, cssY) {
    if (!this.cam) return null;
    const dpr = window.devicePixelRatio || 1;
    const wx = (cssX * dpr - this.cam.x) / this.cam.scale, wy = (cssY * dpr - this.cam.y) / this.cam.scale;
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      if (e.isCharacter && this.isVisible(e, 0) && e.contains(wx, wy)) return e;
    }
    return null;
  }

  isVisible(e, pad = 50) {
    return e.bounds.x1 > this.view.x0 - pad && e.bounds.x0 < this.view.x1 + pad;
  }

  get characters() { return this.entities.filter(e => e.isCharacter); }

  /**
   * Bring a drawing into the scene. Its characters are cut out into their own entities.
   * The rest of the drawing becomes a backdrop unless `backdrop: false`.
   *
   * Placement, either:
   *  - `at: [x, y]`: where the drawing's `anchor` (its ground point: feet, or a lying body's
   *    centre) touches the floor. Scale is `def.baseScale` (or `scale`, to override) times the
   *    floor perspective at that y.
   *  - `x`, `y`, `scale`: the drawing's top-left corner and an explicit scale, no perspective.
   * `rotate` turns the drawing about its placement point, in degrees clockwise. Loading the
   * same drawing twice gives two independent copies.
   *
   * Draw order (depth) comes from where each character stands: the world y of its ground point,
   * so nearer characters draw in front. The ground point is the character's `anchor` (or its
   * first pose's), else the drawing's `anchor` if it has one character, else the bottom-centre
   * of its cutout. An opaque backdrop (a room) sits behind everything; a transparent one (a prop)
   * sits just behind the furthest-back of its own characters. `depth: n` overrides all of this for the drawing: its
   * characters get n (in listed order) and its backdrop n - 1.
   *
   * Drawing options: `resolution` works on a scaled-down copy of a large source (all
   * coordinates in the definition stay in source pixels). `ink` and optional `fill` (one colour
   * or a list) name the drawing's flat colours (paper is sampled). `adapt: { paper, ink }` swaps the drawing's
   * paper and/or ink for the scene's: characters get the scene's paper, and a backdrop's
   * paper turns transparent so it can sit over other things.
   *
   * A character is either one pose (`cutout`, `pins`) or several (`poses: [{ name, cutout,
   * pins, anchor, scale }]`) that she turns between. `anchor` is the point (source px, e.g.
   * between the feet) that stays put through a turn; `scale` evens out a pose drawn smaller.
   * She first appears where pose 0 was drawn. `limbs: [{ name, radius, at: { poseName: [x, y] } }]`
   * names body points shared across poses, which reach toward each other during a turn
   * (`turnReach` 0..1 of the way, at most `turnMax` source px). A pose can have its own `hold`
   * (mood => seconds), and `paper: 'clear'` makes its paper transparent instead of the scene's
   * (for a pose that isn't a solid body, like a burst of script). A character with
   * `paperInside: 'keep'` keeps the drawing's own paper colour wherever it's enclosed by her
   * lines (e.g. paper-coloured halftone tones in her body); only the paper around her, and in
   * the gaps between her limbs, changes.
   *
   * `ink: [r, g, b]` redraws the drawing's ink in that colour (this copy only).
   *
   * A drawing with `wall: true` hangs on the wall instead of standing on the floor: `at` is where
   * its anchor hangs, at `baseScale` with no perspective (also when dragged), it's drawn behind
   * everyone on the floor, and it has no backdrop.
   */
  async loadDrawing(def, { x = 0, y = 0, scale, at, rotate = 0, depth, backdrop = true, ink: inkTo } = {}) {
    if (def.wall) backdrop = false;
    const img = await loadImage(def.src);
    const res = def.resolution ?? 1;
    const rotation = rotate * Math.PI / 180;
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const placement = { at, base: scale ?? def.baseScale ?? 1, perspective: 1, rotate, manualDepth: depth };
    if (at) {
      placement.perspective = def.wall ? 1 : this.perspectiveScale(at[1]);
      scale = placement.base * placement.perspective;
      const [ax, ay] = def.anchor ?? [0, 0];
      x = at[0] - (cos * ax - sin * ay) * scale;
      y = at[1] - (sin * ax + cos * ay) * scale;
    }
    scale ??= 1;
    placement.scale = scale;
    if (!at) { placement.x = x; placement.y = y; placement.base = scale; }
    const k = scale / res; // working pixels -> world units
    const place = (px, py) => [x + (cos * px - sin * py) * k, y + (sin * px + cos * py) * k];
    const sheet = toCanvas(img, res);
    const paper = samplePaper(img);
    const sc = ([px, py]) => [px * res, py * res];
    const posesOf = c => c.poses ?? [{ name: c.id, cutout: c.cutout, pins: c.pins, anchor: c.anchor, paper: c.paper }];
    const cutouts = def.characters.flatMap(c => posesOf(c).map(p => p.cutout.map(sc)));
    const added = [];

    // Colour map for this drawing: [from, to] per palette colour, paper first.
    const ink = def.ink ?? [0, 0, 0];
    const adapt = def.adapt ?? {};
    const fills = !def.fill ? [] : Array.isArray(def.fill[0]) ? def.fill : [def.fill];
    const colours = paperTo => [
      [paper, paperTo],
      [ink, inkTo ?? (adapt.ink ? this.ink : ink)],
      ...fills.map(f => [f, f]),
    ];

    const figures = adapt.paper || adapt.ink ? copyCanvas(sheet) : sheet;
    if (figures !== sheet) recolor(figures, colours(adapt.paper ? this.paper : paper));

    let clear = null; // the sheet with paper made transparent, made on first use
    const clearSheet = () => {
      if (!clear) { clear = copyCanvas(sheet); recolor(clear, colours(null)); }
      return clear;
    };

    const charDepths = [];
    for (const [i, c] of def.characters.entries()) {
      const poses = posesOf(c).map(p => {
        const poly = p.cutout.map(sc);
        const cut = cutOut(p.paper === 'clear' ? clearSheet() : figures, poly);
        if (c.paperInside === 'keep' && p.paper !== 'clear' && figures !== sheet) {
          keepEnclosedPaper(cut.canvas, cutOut(sheet, poly).canvas, paper, {
            gap: Math.max(1, Math.round(10 * res)), reach: Math.max(2, Math.round(40 * res)), ink, fills,
          });
        }
        const local = ([px, py]) => [px - cut.x, py - cut.y];
        const anchor = p.anchor ? sc(p.anchor) : [cut.x, cut.y]; // working px
        const limbs = (c.limbs ?? []).filter(l => l.at[p.name]);
        return {
          name: p.name, source: cut.canvas, anchor: local(anchor), at: anchor, scale: p.scale ?? 1, hold: p.hold,
          pins: [
            ...scalePins(p.pins, res, q => local(sc(q))),
            ...limbs.map(l => ({ name: `${l.name} ↝`, limb: l.name, at: local(sc(l.at[p.name])), radius: l.radius * res })),
          ],
          limbs: Object.fromEntries(limbs.map(l => [l.name, local(sc(l.at[p.name]))])),
          outline: poly.map(local),
        };
      });
      const [ex, ey] = place(...poses[0].at);
      const ground = c.anchor ?? posesOf(c)[0].anchor ?? (def.characters.length === 1 ? def.anchor : null);
      const b = bounds(posesOf(c)[0].cutout.map(sc), 0);
      const [groundX, groundY] = ground ? place(...sc(ground)) : place(b.x + b.w / 2, b.y + b.h);
      const d = depth !== undefined ? depth + i * 0.01 : groundY + (def.wall ? WALL_DEPTH : 0);
      charDepths.push(d);
      added.push(this.add(new Entity({
        ...c,
        id: `${def.id}:${c.id}`,
        poses,
        turnMax: (c.turnMax ?? Infinity) * res,
        x: ex, y: ey, scale: k, rotation,
        depth: d,
        wall: !!def.wall,
        ground: [groundX, groundY],
        placement,
      })));
    }

    if (backdrop) {
      const opaque = !(adapt.paper || adapt.ink);
      const source = fillHoles(sheet, cutouts, paper);
      if (opaque) this.paper = paper;
      else recolor(source, colours(adapt.paper ? null : paper));
      const backDepth = depth !== undefined ? depth - 1
        : opaque ? -1e9
        : Math.min(...charDepths, def.anchor ? place(...sc(def.anchor))[1] : Infinity) - 1;
      added.push(this.add(new Entity({
        id: `${def.id}:backdrop`, source, x, y, scale: k, rotation, depth: backDepth,
        pins: scalePins(def.backdrop?.pins ?? [], res, p => sc(p)),
      })));
    }
    return added;
  }

  camera() {
    const { w, h } = this.renderer.resize();
    const scale = h / this.world.h;
    this.view.w = w / scale;
    if (this.camX === null) this.camX = this.camTarget = this.clampCam(-Infinity); // start at the left end
    // only the target is clamped; the camera eases toward it, so a change in the limits (a
    // character dropped further out, a resized window) glides rather than jumps
    this.camTarget = this.clampCam(this.camTarget);
    this.view.x0 = this.camX;
    this.view.x1 = this.camX + this.view.w;
    return { scale, x: -this.camX * scale, y: -this.world.y * scale };
  }

  start() {
    let last = performance.now();
    const frame = now => {
      const real = Math.min(0.1, (now - last) / 1000);
      const dt = real * this.speed;
      last = now;
      this.frameHooks.forEach(fn => fn(real));
      if (this.camX !== null) this.camX += (this.camTarget - this.camX) * (1 - Math.exp(-real * 8));
      if (!this.paused) for (const e of this.entities) e.update(dt, this, this.isVisible(e));
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  render() {
    const cam = this.cam = this.camera();
    this.renderer.begin(this.paper, cam);
    for (const e of this.entities) {
      if (!this.isVisible(e, 0)) continue;
      // a flickering entity dims and jitters as a whole (but rests while paused, e.g. ?still)
      const [glow, nudge] = e.flicker && !this.paused ? e.flicker(e.clock, e.mood) : [1, 0];
      for (const { pose, alpha, squash, dx = 0 } of e.layers()) {
        this.renderer.draw(this.handles.get(pose), pose.mesh, {
          x: e.x + dx + nudge, y: e.y, scale: e.scale * pose.scale, rotation: e.rotation, anchor: pose.anchor, squash, alpha: alpha * glow,
        });
      }
    }
    this.drawOverlay(cam);
  }

  drawOverlay(cam) {
    const o = this.overlay, ctx = o.getContext('2d');
    if (o.width !== this.renderer.canvas.width || o.height !== this.renderer.canvas.height) {
      o.width = this.renderer.canvas.width;
      o.height = this.renderer.canvas.height;
    }
    ctx.clearRect(0, 0, o.width, o.height);
    for (const fn of this.overlayHooks) fn(ctx, cam);
    if (!this.showPins) return;
    const toScreen = ([wx, wy]) => [wx * cam.scale + cam.x, wy * cam.scale + cam.y];
    const dpr = window.devicePixelRatio || 1;

    for (const e of this.entities.filter(en => this.isVisible(en, 0))) for (const { pose, squash } of e.layers()) {
      const screen = (x, y) => toScreen(e.toWorld(x, y, pose, squash));
      if (pose.outline) {
        ctx.beginPath();
        pose.outline.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](...screen(x, y)));
        ctx.closePath();
        ctx.setLineDash([4 * dpr, 4 * dpr]);
        ctx.strokeStyle = 'rgba(40, 110, 220, 0.7)';
        ctx.lineWidth = dpr;
        ctx.stroke();
        ctx.setLineDash([]);
      }
      pose.pins.forEach((p, i) => {
        const [dx, dy] = pose.offsets[i];
        const [sx, sy] = screen(p.at[0] + dx, p.at[1] + dy);
        ctx.beginPath();
        ctx.arc(sx, sy, p.radius * e.scale * pose.scale * cam.scale, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(235, 100, 50, 0.35)';
        ctx.stroke();
        ctx.fillStyle = 'rgb(235, 100, 50)';
        ctx.fillRect(sx - 4 * dpr, sy - 4 * dpr, 8 * dpr, 8 * dpr);
        ctx.font = `${11 * dpr}px system-ui, sans-serif`;
        ctx.fillText(p.name, sx + 7 * dpr, sy - 6 * dpr);
      });
    }
  }
}

/** Pins from source pixels to working pixels: position via `place`, radius and motion by `res`. */
function scalePins(pins, res, place) {
  return pins.map(p => ({
    ...p,
    at: place(p.at),
    radius: p.radius * res,
    core: (p.core ?? 0) * res,
    move: res === 1 ? p.move : (c, m) => p.move(c, m).map(v => v * res),
  }));
}
