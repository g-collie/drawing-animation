// A grid mesh laid over one texture. Pins pull nearby vertices with a Gaussian falloff,
// so the drawing's lines bend smoothly instead of breaking.

const MIN_WEIGHT = 0.002;

export class WarpMesh {
  constructor(width, height, cell = 12) {
    const gx = Math.max(1, Math.round(width / cell));
    const gy = Math.max(1, Math.round(height / cell));
    const nv = (gx + 1) * (gy + 1);
    if (nv > 65535) throw new Error(`Mesh too dense (${nv} vertices); raise the cell size`);

    this.width = width;
    this.height = height;
    this.base = new Float32Array(nv * 2);
    this.uv = new Float32Array(nv * 2);
    this.pos = new Float32Array(nv * 2);
    for (let j = 0; j <= gy; j++) {
      for (let i = 0; i <= gx; i++) {
        const k = j * (gx + 1) + i;
        this.base[2 * k] = (i / gx) * width;
        this.base[2 * k + 1] = (j / gy) * height;
        this.uv[2 * k] = i / gx;
        this.uv[2 * k + 1] = j / gy;
      }
    }
    this.pos.set(this.base);

    this.indices = new Uint16Array(gx * gy * 6);
    let n = 0;
    for (let j = 0; j < gy; j++) {
      for (let i = 0; i < gx; i++) {
        const a = j * (gx + 1) + i, b = a + 1, c = a + gx + 1, d = c + 1;
        this.indices.set([a, b, c, b, d, c], n);
        n += 6;
      }
    }
    this.pins = [];
  }

  /**
   * Add a pin at local (x, y). Only vertices with a meaningful weight are stored. With a `core`,
   * everything within `core` px moves rigidly with the pin (e.g. a pupil sliding as one piece)
   * and the falloff of `radius` starts at its edge.
   */
  addPin(x, y, radius, core = 0) {
    const idx = [], w = [];
    const inv = 1 / (2 * radius * radius);
    for (let k = 0; k < this.base.length / 2; k++) {
      const dx = this.base[2 * k] - x, dy = this.base[2 * k + 1] - y;
      const d = Math.max(0, Math.hypot(dx, dy) - core);
      const wk = Math.exp(-d * d * inv);
      if (wk > MIN_WEIGHT) { idx.push(k); w.push(wk); }
    }
    this.pins.push({ x, y, radius, core, idx: Uint32Array.from(idx), w: Float32Array.from(w) });
  }

  /** Displace vertices by each pin's [dx, dy] offset, in the same order pins were added. */
  deform(offsets) {
    const pos = this.pos;
    pos.set(this.base);
    for (let p = 0; p < this.pins.length; p++) {
      const [dx, dy] = offsets[p];
      if (dx === 0 && dy === 0) continue;
      const { idx, w } = this.pins[p];
      for (let i = 0; i < idx.length; i++) {
        const k = idx[i];
        pos[2 * k] += dx * w[i];
        pos[2 * k + 1] += dy * w[i];
      }
    }
  }
}
