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
