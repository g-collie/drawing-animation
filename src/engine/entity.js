import { WarpMesh } from './warp.js';

// One animated layer in the scene: a texture on a warp mesh, placed in world space.
// A character is an entity with moods; a backdrop is an entity without.

const MOOD_EASE_SECONDS = 1.2;

export class Entity {
  /**
   * @param {object} o
   * @param {string} o.id
   * @param {string} [o.name]           shown in the controls
   * @param {HTMLCanvasElement} o.source texture
   * @param {number} o.x, o.y, [o.scale=1], [o.rotation=0], [o.depth=0]  placement in world units
   *   (rotation in radians, about the local origin); higher depth draws on top
   * @param {Array}  [o.pins]           [{ name, at: [x, y] local px, radius, move(clock, mood) -> [dx, dy] }]
   * @param {object} [o.moods]          { key: { label, value } }, values 0..1
   * @param {object} [o.clocks]         { name: mood => tempo }; each clock advances at its tempo
   * @param {Function} [o.think]        (self, scene, dt) => void, for reacting to other entities
   * @param {Array}  [o.outline]        cut-out polygon in local px, for the debug overlay
   */
  constructor(o) {
    Object.assign(this, { name: o.id, scale: 1, rotation: 0, depth: 0, pins: [], moods: {}, clocks: {}, think: null, outline: null }, o);
    this.mesh = new WarpMesh(this.source.width, this.source.height);
    for (const p of this.pins) this.mesh.addPin(p.at[0], p.at[1], p.radius);

    this.mood = {};
    this.moodTarget = {};
    for (const [k, def] of Object.entries(this.moods)) this.mood[k] = this.moodTarget[k] = def.value;

    this.clock = { t: 0 };
    for (const k of Object.keys(this.clocks)) this.clock[k] = 0;
    this.offsets = this.pins.map(() => [0, 0]);
  }

  get isCharacter() { return Object.keys(this.moods).length > 0; }

  /** Set where a mood is heading; the current value eases toward it. */
  setMood(key, value) { this.moodTarget[key] = value; }

  update(dt, scene) {
    const k = 1 - Math.exp(-dt / MOOD_EASE_SECONDS);
    for (const key in this.mood) this.mood[key] += (this.moodTarget[key] - this.mood[key]) * k;
    if (this.think) this.think(this, scene, dt);

    this.clock.t += dt;
    for (const [name, tempo] of Object.entries(this.clocks)) this.clock[name] += dt * tempo(this.mood);

    this.offsets = this.pins.map(p => p.move(this.clock, this.mood));
    this.mesh.deform(this.offsets);
  }

  /** Local point -> world point. */
  toWorld(x, y) {
    const c = Math.cos(this.rotation), s = Math.sin(this.rotation);
    x *= this.scale; y *= this.scale;
    return [this.x + c * x - s * y, this.y + s * x + c * y];
  }
}
