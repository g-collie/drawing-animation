import { WarpMesh } from './warp.js';

// One thing in the scene, placed in world space. Each entity has one or more poses, and each
// pose is a texture on a warp mesh with its own pins. A character is an entity with moods; a
// backdrop is an entity without. A character with several poses turns between them now and
// then: she narrows around her anchor (her feet) like a paper cutout spinning, swaps pose at
// the middle of the turn, and widens again. If the poses share named `limbs`, each limb also
// reaches part of the way toward where it is in the other pose as she turns, so the swap reads
// as a movement rather than a cut. With `turnLead`, the limbs start moving that many seconds
// before the turn itself, so she visibly begins to shift into the next pose and then flips.
//
// `transition: 'flicker'` swaps poses differently: the new pose fades in through a couple of
// soft pulses (like a light flickering on) with a slight, stepped sideways jitter, for a
// character that blinks into another state.
// Each pose can have its own `hold`, so one state can be long and another only a flash.
const FLICKER = [ // [u, opacity of the incoming pose]; the outgoing pose gets the rest
  [0, 0], [0.18, 0.6], [0.32, 0.25], [0.52, 0.85], [0.68, 0.55], [1, 1],
];
const JITTER = 5;      // world units, at most
const JITTER_STEPS = 14; // jitter changes this many times per second, not every frame

const MOOD_EASE_SECONDS = 1.2;
const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export class Entity {
  /**
   * @param {object} o
   * @param {string} o.id
   * @param {string} [o.name]           her human name, at the top of her hover card
   * @param {string} [o.title]          a short description (the drawing's working title)
   * @param {number} o.x, o.y, [o.scale=1], [o.rotation=0], [o.depth=0]  where the active pose's
   *   anchor sits in world units (rotation in radians); higher depth draws on top
   * @param {Array}  [o.poses]          [{ name, source, pins, outline, anchor: [x, y] local px, scale }]
   * @param {HTMLCanvasElement} [o.source], [o.pins], [o.outline]  shorthand for a single pose
   *   anchored at its top-left corner. Pins: { name, at: [x, y] local px, radius, move(clock, mood) -> [dx, dy] }
   * @param {object} [o.moods]          { key: { label, value } }, values 0..1
   * @param {object} [o.clocks]         { name: mood => tempo }; each clock advances at its tempo
   * @param {Function} [o.think]        (self, scene, dt) => void, for reacting to other entities
   * @param {Function} [o.hold]         mood => seconds to hold a pose before turning (multi-pose
   *   only); a pose's own `hold` takes precedence. Called afresh each time, so it can be random.
   * @param {string} [o.transition='turn']  'turn' (paper-cutout spin) or 'flicker' (soft glitch)
   * @param {number} [o.turnTime=1.4]   seconds a turn or flicker takes
   * @param {number} [o.turnReach=0.35] how far limbs travel toward the other pose (0..1)
   * @param {number} [o.turnMax=Infinity] cap on that travel, local px
   * @param {number} [o.turnLead=0]     seconds before a turn that the limbs start moving
   *   Limbs: pose.limbs = { name: [x, y] local px }, driven by pins with `limb: name`.
   * @param {number} [o.cell=12]       warp mesh cell size in working px; smaller bends small
   *   details (eyes) more smoothly. Pins may have a `core`: a radius that moves rigidly.
   * @param {Function} [o.flicker]      (clock, mood) => [alpha, dx]: dims the whole entity and
   *   nudges it sideways (world units) each frame, for things that flicker like a light
   * @param {boolean} [o.wall]          hangs on the wall: no floor perspective when moved, and
   *   always drawn behind everyone standing on the floor
   */
  constructor(o) {
    const { poses, source, pins, outline, cutout, ...rest } = o;
    Object.assign(this, {
      name: o.id, scale: 1, rotation: 0, depth: 0, moods: {}, clocks: {}, think: null,
      cell: 12, hold: () => 12, transition: 'turn', turnTime: 1.4, turnReach: 0.35, turnMax: Infinity, turnLead: 0,
    }, rest);

    this.poses = (poses ?? [{ name: o.id, source, pins: pins ?? [], outline }]).map(p => {
      const mesh = new WarpMesh(p.source.width, p.source.height, this.cell);
      for (const pin of p.pins) mesh.addPin(pin.at[0], pin.at[1], pin.radius, pin.core);
      return { anchor: [0, 0], scale: 1, outline: null, limbs: {}, ...p, mesh, offsets: p.pins.map(() => [0, 0]) };
    });
    this.pose = 0;
    this.turn = null; // { from, to, t } while turning

    this.mood = {};
    this.moodTarget = {};
    for (const [k, def] of Object.entries(this.moods)) this.mood[k] = this.moodTarget[k] = def.value;
    // Clocks start at a random point so copies of the same drawing don't move in lockstep.
    this.holdLeft = this.holdFor(0) * (0.4 + Math.random());
    this.clock = { t: Math.random() * 60 };
    for (const k of Object.keys(this.clocks)) this.clock[k] = Math.random() * 60;
  }

  // characters can be hovered and dragged: anything with moods, and anything on the wall
  get isCharacter() { return Object.keys(this.moods).length > 0 || !!this.wall; }

  /** Set where a mood is heading; the current value eases toward it. */
  setMood(key, value) { this.moodTarget[key] = value; }

  /** Seconds to hold pose `i` this time. */
  holdFor(i) { return (this.poses[i].hold ?? this.hold)(this.mood); }

  /** Ask for a turn: with a lead-in, cut the hold short so the limbs get to move first. */
  requestTurn() {
    if (this.turn || this.poses.length < 2) return;
    if (this.turnLead > 0) this.holdLeft = Math.min(this.holdLeft, this.turnLead);
    else this.startTurn();
  }

  /** 0..1 through the lead-in before the next turn (0 when not in one). */
  get leadIn() {
    if (this.turn || this.poses.length < 2 || !(this.turnLead > 0) || this.holdLeft >= this.turnLead) return 0;
    return 1 - Math.max(0, this.holdLeft) / this.turnLead;
  }

  /** Start turning to another pose (the next one by default). Ignored mid-turn. */
  startTurn(to = (this.pose + 1) % this.poses.length) {
    if (this.turn || this.poses.length < 2 || to === this.pose) return;
    this.turn = { from: this.pose, to, t: 0 };
  }

  /** Advance time. Off screen (`visible` false) the clocks and turns run but nothing deforms. */
  update(dt, scene, visible = true) {
    const k = 1 - Math.exp(-dt / MOOD_EASE_SECONDS);
    for (const key in this.mood) this.mood[key] += (this.moodTarget[key] - this.mood[key]) * k;
    if (this.think) this.think(this, scene, dt);

    this.clock.t += dt;
    for (const [name, tempo] of Object.entries(this.clocks)) this.clock[name] += dt * tempo(this.mood);

    if (this.turn) {
      this.turn.t += dt;
      if (this.turn.t >= this.turnTime) {
        this.pose = this.turn.to;
        this.turn = null;
        this.holdLeft = this.holdFor(this.pose);
      }
    } else if (this.poses.length > 1 && (this.holdLeft -= dt) <= 0) {
      this.startTurn();
    }

    if (!visible) return;
    for (const { pose } of this.layers()) {
      pose.offsets = pose.pins.map(p => (p.limb ? this.reach(pose, p) : p.move(this.clock, this.mood)));
      pose.mesh.deform(pose.offsets);
    }
  }

  /** What to draw this frame: one layer normally, two crossfading mid-turn. */
  layers() {
    if (!this.turn) return [{ pose: this.poses[this.pose], alpha: 1, squash: 1 }];
    const u = this.turn.t / this.turnTime;
    if (this.transition === 'flicker') {
      const from = this.poses[this.turn.from], to = this.poses[this.turn.to];
      const i = FLICKER.findIndex(([at]) => at >= u);
      const [u0, a0] = FLICKER[Math.max(0, i - 1)], [u1, a1] = FLICKER[Math.max(0, i)];
      const a = u1 > u0 ? a0 + (a1 - a0) * (u - u0) / (u1 - u0) : a1;
      // stepped pseudo-random jitter, strongest mid-flicker, gone at either end
      const step = Math.floor(this.turn.t * JITTER_STEPS);
      const dx = (Math.sin(step * 12.9898 + this.turn.to * 78.233) * 43758.5453 % 1) * JITTER * Math.sin(Math.PI * u);
      return [
        { pose: from, alpha: 1 - a, squash: 1, dx },
        { pose: to, alpha: a, squash: 1, dx },
      ].filter(l => l.alpha > 0.001);
    }
    const squash = 0.12 + 0.88 * Math.abs(Math.cos(Math.PI * u));
    const fade = smoothstep(0.42, 0.58, u);
    return [
      { pose: this.poses[this.turn.to], alpha: fade, squash },
      { pose: this.poses[this.turn.from], alpha: 1 - fade, squash },
    ].filter(l => l.alpha > 0.001);
  }

  /**
   * Offset for a limb pin mid-turn: the outgoing pose reaches toward the incoming pose's limb,
   * the incoming pose starts reaching back toward the outgoing one and settles.
   */
  reach(pose, pin) {
    const LEAD_SHARE = 0.6; // how much of the reach happens in the lead-in, before the flip
    let from, to, env;
    if (this.turn) {
      from = this.poses[this.turn.from];
      to = this.poses[this.turn.to];
      const u = this.turn.t / this.turnTime;
      const lead = this.turnLead > 0 ? LEAD_SHARE : 0;
      env = pose === from ? lead + (1 - lead) * smoothstep(0, 0.58, u) : 1 - smoothstep(0.42, 1, u);
    } else if (this.leadIn > 0) {
      from = this.poses[this.pose];
      to = this.poses[(this.pose + 1) % this.poses.length];
      if (pose !== from) return [0, 0];
      env = LEAD_SHARE * smoothstep(0, 1, this.leadIn);
    } else return [0, 0];
    const other = pose === from ? to : from;
    const there = other.limbs[pin.limb];
    if (!there) return [0, 0];
    // the other pose's limb, expressed in this pose's local px (both measured from the anchor)
    const k = other.scale / pose.scale;
    let dx = (pose.anchor[0] + (there[0] - other.anchor[0]) * k - pin.at[0]) * this.turnReach;
    let dy = (pose.anchor[1] + (there[1] - other.anchor[1]) * k - pin.at[1]) * this.turnReach;
    const len = Math.hypot(dx, dy);
    if (len > this.turnMax) { dx *= this.turnMax / len; dy *= this.turnMax / len; }
    return [dx * env, dy * env];
  }

  /** World point -> local point of a pose (inverse of toWorld). */
  toLocal(wx, wy, pose = this.poses[this.pose], squash = 1) {
    const c = Math.cos(-this.rotation), s = Math.sin(-this.rotation);
    const dx = wx - this.x, dy = wy - this.y;
    const rx = c * dx - s * dy, ry = s * dx + c * dy;
    return [pose.anchor[0] + rx / (squash * pose.scale * this.scale), pose.anchor[1] + ry / (pose.scale * this.scale)];
  }

  /** Is a world point inside the character's current outline (ignoring the warp)? */
  contains(wx, wy) {
    return this.layers().some(({ pose, squash, alpha }) => {
      if (!pose.outline || alpha < 0.5) return false;
      const [x, y] = this.toLocal(wx, wy, pose, squash);
      let inside = false;
      for (let i = 0, j = pose.outline.length - 1; i < pose.outline.length; j = i++) {
        const [xi, yi] = pose.outline[i], [xj, yj] = pose.outline[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      return inside;
    });
  }

  /** Local point of a pose -> world point. */
  toWorld(x, y, pose = this.poses[this.pose], squash = 1) {
    const c = Math.cos(this.rotation), s = Math.sin(this.rotation);
    x = (x - pose.anchor[0]) * squash * pose.scale * this.scale;
    y = (y - pose.anchor[1]) * pose.scale * this.scale;
    return [this.x + c * x - s * y, this.y + s * x + c * y];
  }
}
