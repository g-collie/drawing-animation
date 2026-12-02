// Small time-shaping helpers for building idle motion. All are pure functions of time.

export const TAU = Math.PI * 2;

export const ease = x => x * x * (3 - 2 * x);

/** Positive modulo: where `t` sits inside a repeating `period`, after `offset`. */
export const phase = (t, period, offset = 0) => (((t - offset) % period) + period) % period;

/** Slow in-out breath, 0..1, one cycle per `period` seconds. */
export const breath = (t, period = 4.4) => 0.5 - 0.5 * Math.cos(TAU * t / period);

/** A long sigh every `period` s: quick-ish inhale, slower exhale, then rest. 0..1. */
export function sigh(t, period = 13, offset = 6, inhale = 1.6, exhale = 3) {
  const s = phase(t, period, offset);
  if (s < inhale) return Math.sin((s / inhale) * Math.PI / 2) ** 2;
  if (s < inhale + exhale) return Math.cos(((s - inhale) / exhale) * Math.PI / 2) ** 2;
  return 0;
}

/** `n` smooth taps of length `tapLen`, once per `period`, starting at `offset`. 0..1. */
export function taps(t, period, offset, n, tapLen) {
  const s = phase(t, period, offset);
  if (s > n * tapLen) return 0;
  return Math.sin(Math.PI * (s % tapLen) / tapLen) ** 2;
}

/** A repeatable pseudo-random number in 0..1 for an integer (or any number) `n`. */
export const hash = n => { const v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };

// Shape of one flicker burst: [u, dimming], u 0..1 through the burst.
const BURST = [[0, 0], [0.1, 0.7], [0.2, 0.15], [0.34, 0.9], [0.48, 0.3], [0.6, 0.65], [0.78, 0.1], [1, 0]];

/**
 * Dimming 0..1 for a light that's steady most of the time and flickers in short bursts: one
 * burst of `len` seconds every `period` seconds, each a little stronger or weaker than the last.
 * 0 is fully lit.
 */
export function flicker(t, period = 9, len = 0.9, offset = 0) {
  const s = phase(t, period, offset);
  if (s > len) return 0;
  const strength = 0.35 + 0.65 * hash(Math.floor((t - offset) / period));
  const u = s / len, i = BURST.findIndex(([at]) => at >= u);
  const [u0, a0] = BURST[Math.max(0, i - 1)], [u1, a1] = BURST[Math.max(0, i)];
  return strength * (u1 > u0 ? a0 + (a1 - a0) * (u - u0) / (u1 - u0) : a1);
}

/**
 * A burst of activity `len` s long once every `period` s: 0 at rest, rising quickly to 1 and
 * easing off again. Returns [envelope 0..1, burst number] (the number varies each burst, e.g.
 * via `hash`).
 */
export function burst(t, period, len, offset = 0) {
  const s = phase(t, period, offset), n = Math.floor((t - offset) / period);
  if (s > len) return [0, n];
  const k = Math.min(0.15, len / 4);
  return [ease(Math.min(1, s / k, (len - s) / (2 * k))), n];
}

/**
 * Where a pair of eyes looks: holds each gaze, then darts to the next in `dart` seconds.
 * `keys` is [[time s, x, y], ...] from time 0, within one `period`; x, y are -1..1.
 */
export function glances(t, period, keys, dart = 0.12) {
  const s = phase(t, period);
  let i = keys.length - 1;
  while (i > 0 && keys[i][0] > s) i--;
  const [t0, x1, y1] = keys[i], [, x0, y0] = keys[(i + keys.length - 1) % keys.length];
  const u = ease(Math.min(1, (s - t0) / dart));
  return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u];
}

/**
 * Looping keyframes with eased transitions.
 * `keys` is [[time0to1, value], ...] covering 0..1; the loop lasts `period` seconds.
 */
export function keyframes(t, period, keys) {
  const s = phase(t, period) / period;
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i], [b, vb] = keys[i + 1];
    if (s >= a && s <= b) return va + (vb - va) * ease((s - a) / (b - a || 1));
  }
  return keys[keys.length - 1][1];
}
