import { Renderer } from './renderer.js';
import { Entity } from './entity.js';
import { loadImage, samplePaper, toCanvas, recolor, copyCanvas, cutOut, fillHoles } from './cutout.js';

// The shared space every character lives in. Owns the clock, the render loop and the
// camera, which fits the `world` rectangle ({ x, y, w, h } in world units) into the canvas.

export class Scene {
  constructor(canvas, overlay, { world = { x: 0, y: 0, w: 1254, h: 1460 }, paper = [247, 242, 221], ink = [27, 27, 27] } = {}) {
    this.renderer = new Renderer(canvas);
    this.overlay = overlay;
    this.world = { x: 0, y: 0, ...world };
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
    this.entities.push(entity);
    this.entities.sort((a, b) => a.depth - b.depth);
    for (const pose of entity.poses) this.handles.set(pose, this.renderer.prepare(pose.source, pose.mesh));
    this.listeners.forEach(fn => fn(entity));
    return entity;
  }

  onAdd(fn) { this.listeners.push(fn); }

  get characters() { return this.entities.filter(e => e.isCharacter); }

  /**
   * Bring a drawing into the scene. Its characters are cut out into their own entities.
   * The rest of the drawing becomes a backdrop unless `backdrop: false`.
   * `x`, `y`, `scale` place the drawing's top-left corner in world units; `rotate` turns the
   * drawing about that corner, in degrees clockwise.
   *
   * Drawing options: `resolution` works on a scaled-down copy of a large source (all
   * coordinates in the definition stay in source pixels). `ink` and optional `fill` name the
   * drawing's flat colours (paper is sampled). `adapt: { paper, ink }` swaps the drawing's
   * paper and/or ink for the scene's: characters get the scene's paper, and a backdrop's
   * paper turns transparent so it can sit over other things.
   *
   * A character is either one pose (`cutout`, `pins`) or several (`poses: [{ name, cutout,
   * pins, anchor, scale }]`) that she turns between. `anchor` is the point (source px, e.g.
   * between the feet) that stays put through a turn; `scale` evens out a pose drawn smaller.
   * She first appears where pose 0 was drawn. `limbs: [{ name, radius, at: { poseName: [x, y] } }]`
   * names body points shared across poses, which reach toward each other during a turn
   * (`turnReach` 0..1 of the way, at most `turnMax` source px).
   */
  async loadDrawing(def, { x = 0, y = 0, scale = 1, rotate = 0, depth = 0, backdrop = true } = {}) {
    const img = await loadImage(def.src);
    const res = def.resolution ?? 1;
    const k = scale / res; // working pixels -> world units
    const rotation = rotate * Math.PI / 180;
    const cos = Math.cos(rotation), sin = Math.sin(rotation);
    const place = (px, py) => [x + (cos * px - sin * py) * k, y + (sin * px + cos * py) * k];
    const sheet = toCanvas(img, res);
    const paper = samplePaper(img);
    const sc = ([px, py]) => [px * res, py * res];
    const posesOf = c => c.poses ?? [{ name: c.id, cutout: c.cutout, pins: c.pins }];
    const cutouts = def.characters.flatMap(c => posesOf(c).map(p => p.cutout.map(sc)));
    const added = [];

    // Colour map for this drawing: [from, to] per palette colour, paper first.
    const ink = def.ink ?? [0, 0, 0];
    const adapt = def.adapt ?? {};
    const colours = paperTo => [
      [paper, paperTo],
      [ink, adapt.ink ? this.ink : ink],
      ...(def.fill ? [[def.fill, def.fill]] : []),
    ];

    if (backdrop) {
      const source = fillHoles(sheet, cutouts, paper);
      if (adapt.paper || adapt.ink) recolor(source, colours(adapt.paper ? null : paper));
      else this.paper = paper;
      added.push(this.add(new Entity({
        id: `${def.id}:backdrop`, source, x, y, scale: k, rotation, depth,
        pins: scalePins(def.backdrop?.pins ?? [], res, p => sc(p)),
      })));
    }

    const figures = adapt.paper || adapt.ink ? copyCanvas(sheet) : sheet;
    if (figures !== sheet) recolor(figures, colours(adapt.paper ? this.paper : paper));

    for (const [i, c] of def.characters.entries()) {
      const poses = posesOf(c).map(p => {
        const poly = p.cutout.map(sc);
        const cut = cutOut(figures, poly);
        const local = ([px, py]) => [px - cut.x, py - cut.y];
        const anchor = p.anchor ? sc(p.anchor) : [cut.x, cut.y]; // working px
        const limbs = (c.limbs ?? []).filter(l => l.at[p.name]);
        return {
          name: p.name, source: cut.canvas, anchor: local(anchor), at: anchor, scale: p.scale ?? 1,
          pins: [
            ...scalePins(p.pins, res, q => local(sc(q))),
            ...limbs.map(l => ({ name: `${l.name} ↝`, limb: l.name, at: local(sc(l.at[p.name])), radius: l.radius * res })),
          ],
          limbs: Object.fromEntries(limbs.map(l => [l.name, local(sc(l.at[p.name]))])),
          outline: poly.map(local),
        };
      });
      const [ex, ey] = place(...poses[0].at);
      added.push(this.add(new Entity({
        ...c,
        id: `${def.id}:${c.id}`,
        poses,
        turnMax: (c.turnMax ?? Infinity) * res,
        x: ex, y: ey, scale: k, rotation,
        depth: depth + (c.depth ?? 1 + i),
      })));
    }
    return added;
  }

  camera() {
    const { w, h } = this.renderer.resize();
    const { x, y, w: ww, h: wh } = this.world;
    const scale = Math.min(w / ww, h / wh);
    return { scale, x: (w - ww * scale) / 2 - x * scale, y: (h - wh * scale) / 2 - y * scale };
  }

  start() {
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(0.1, (now - last) / 1000) * this.speed;
      last = now;
      if (!this.paused) for (const e of this.entities) e.update(dt, this);
      this.render();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  render() {
    const cam = this.camera();
    this.renderer.begin(this.paper, cam);
    for (const e of this.entities) {
      for (const { pose, alpha, squash } of e.layers()) {
        this.renderer.draw(this.handles.get(pose), pose.mesh, {
          x: e.x, y: e.y, scale: e.scale * pose.scale, rotation: e.rotation, anchor: pose.anchor, squash, alpha,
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
    if (!this.showPins) return;
    const toScreen = ([wx, wy]) => [wx * cam.scale + cam.x, wy * cam.scale + cam.y];
    const dpr = window.devicePixelRatio || 1;

    for (const e of this.entities) for (const { pose, squash } of e.layers()) {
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
    move: res === 1 ? p.move : (c, m) => p.move(c, m).map(v => v * res),
  }));
}
