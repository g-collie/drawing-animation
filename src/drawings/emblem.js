import { TAU, hash, burst, glances, ease, phase, keyframes } from '../engine/motion.js';

// Wall emblems: small black-ink symbols from the `symbols/` folder, hung on the wall behind
// the figures. Each is one character with only its ink showing (no paper), drawn behind
// everyone, with no perspective. Most hang still; drag them to rearrange the wall.
//
// Some emblems move (all in source px; see the two helpers below):
//  - `skitter`: legs that scuttle in quick bursts every so often, claws raised (the crabs).
//  - `suspicious`: eyes that hold a look, dart to another, and narrow (balaclava, helm).
//  - `swim`: a wave runs down the body to a swishing tail, drifting side to side (the fish).
//  - `breathe`: slow in-breath, then a snort that billows a cloud out (the bull).
//  - `wind`: trees lean and sway in gusts, fronds fluttering (the palms).
//  - `hop`: hops from one foot to the other and back (the eye rose, on its two lowest leaves).
// `cell` makes the warp mesh finer (working px) for small details like eyes.

export function emblem({ id, src, name, resolution = 1, baseScale, anchor, cutout,
  skitter, suspicious, hop, swim, breathe, wind, cell }) {
  const moves = [skitter && skitterPins(skitter), suspicious && suspiciousPins(suspicious), hop && hopPins(hop),
    swim && swimPins(swim), breathe && breathePins(breathe), wind && windPins(wind)].filter(Boolean);
  return {
    id,
    src,
    resolution,
    baseScale,
    anchor, // the emblem's middle: `at` in main.js is where it hangs
    ink: [0, 0, 0],
    adapt: { ink: true }, // black ink becomes the scene's ink
    wall: true,
    characters: [{
      id: 'emblem',
      name,
      title: 'Wall emblem',
      paper: 'clear', // only the ink shows; the wall shows through
      cutout,         // a loose outline around the ink, for hovering and dragging
      pins: moves.flatMap(mv => mv.pins),
      cell,
      moods: Object.assign({}, ...moves.map(mv => mv.moods)),
      clocks: Object.assign({}, ...moves.map(mv => mv.clocks)),
    }],
  };
}

const norm = ([x, y]) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };

/**
 * Legs that skitter: every `every` s (at the default Skittishness) a burst of `len` s where
 * each leg swings sideways `swing` px at its tip (half at its knee) at `hz` steps a second,
 * lifting `lift` px toward its hip on the forward stroke. Legs are out of step with each other
 * (a ripple along each side), and each burst leans a bit one way or the other.
 *   legs:  [{ hip: [x, y], tip: [x, y], knee?: [x, y] }]  knee defaults to halfway
 *   claws: [{ at: [x, y], radius, move: [dx, dy] }]  raised by `move` during a burst, snapping
 * Knobs: swing, lift, radius (tip pin), hz, every, len. Slider: Skittishness.
 */
function skitterPins({ legs, claws = [], swing = 80, lift = 50, radius = 110, hz = 6, every = 7, len = 1.1 }) {
  const jerk = v => Math.tanh(2.5 * v) / Math.tanh(2.5); // quick strokes, brief stops
  const env = c => burst(c.skitter, every, len);
  const pins = legs.flatMap((leg, i) => {
    const knee = leg.knee ?? [(leg.hip[0] + leg.tip[0]) / 2, (leg.hip[1] + leg.tip[1]) / 2];
    const along = norm([leg.hip[0] - leg.tip[0], leg.hip[1] - leg.tip[1]]); // tip -> hip
    const across = [-along[1], along[0]];
    const ph = i * 1.9;
    const move = share => (c, m) => {
      const [e, n] = env(c);
      if (!e) return [0, 0];
      const k = 0.6 + 0.8 * m.skittish;
      const w = TAU * hz * c.t + ph;
      const sw = (jerk(Math.sin(w)) + 0.5 * (hash(n) - 0.5)) * swing * share * e * k;
      const up = Math.max(0, Math.cos(w)) * lift * share * e * k;
      return [across[0] * sw + along[0] * up, across[1] * sw + along[1] * up];
    };
    return [
      { name: `leg ${i + 1} knee`, at: knee, radius: radius * 1.2, move: move(0.5) },
      { name: `leg ${i + 1}`, at: leg.tip, radius, move: move(1) },
    ];
  });
  claws.forEach((claw, i) => pins.push({
    name: `claw ${i + 1}`, at: claw.at, radius: claw.radius,
    move: (c, m) => {
      const [e] = env(c);
      const snap = 0.7 + 0.3 * Math.sin(TAU * hz / 2 * c.t + i * Math.PI);
      return claw.move.map(v => v * e * snap * (0.6 + 0.8 * m.skittish));
    },
  }));
  return {
    pins,
    moods: { skittish: { label: 'Skittishness', value: 0.5 } },
    clocks: { skitter: m => 0.4 + 1.2 * m.skittish }, // bursts come more often
  };
}

// A wary look about: hold, glance one way, the other, a quick double-take, back to the middle.
const LOOK_ABOUT = [[0, 0, 0], [1.6, -1, 0.15], [4.2, 1, 0.05], [6.4, 0.25, -0.35], [7.6, -1, 0], [8.05, 1, 0], [8.5, -1, 0], [9.8, 0, 0.1]];

/**
 * Eyes that look about with suspicion: each pupil slides up to `look` px (x, y) following a
 * pattern of holds and quick darts, and the lids narrow by `squint` px, most when looking
 * sideways.
 *   eyes: [{ at: [x, y], core, radius, lids?: [[x, y] top, [x, y] bottom], lidRadius }]
 *   `core` is the pupil's radius (it slides rigidly); `radius` is the falloff around it.
 * Knobs: look, squint, period (s for the whole pattern), dart (s per glance). Slider: Suspicion.
 */
function suspiciousPins({ eyes, look = [40, 15], squint = 20, period = 12, dart = 0.12, keys = LOOK_ABOUT }) {
  const gaze = c => glances(c.gaze, period, keys, dart);
  const narrow = (c, m) => (0.3 + 0.7 * m.suspicion) * (0.4 + 0.6 * Math.abs(gaze(c)[0]));
  const pins = [];
  eyes.forEach((eye, i) => {
    pins.push({ name: `eye ${i + 1}`, at: eye.at, core: eye.core ?? 0, radius: eye.radius, move: c => {
      const [gx, gy] = gaze(c);
      return [gx * look[0], gy * look[1]];
    } });
    if (eye.lids) {
      const [top, bottom] = eye.lids, r = eye.lidRadius ?? eye.radius;
      pins.push({ name: `lid ${i + 1}`, at: top, radius: r, move: (c, m) => [0, squint * narrow(c, m)] });
      pins.push({ name: `lower lid ${i + 1}`, at: bottom, radius: r, move: (c, m) => [0, -0.6 * squint * narrow(c, m)] });
    }
  });
  return {
    pins,
    moods: { suspicion: { label: 'Suspicion', value: 0.5 } },
    clocks: { gaze: m => 0.6 + 0.8 * m.suspicion }, // glances come quicker
  };
}

/**
 * Hopping between two stances: the drawn one, and another where the weight is on the other
 * foot. Every `every` s (at the default Bounciness) it springs up, everything rising by its
 * `rise` px, and lands in the other stance; next hop it lands back in the drawn one.
 *   parts: [{ name, at: [x, y], radius, shift: [dx, dy], rise }]  `shift` is where that part
 *          sits in the other stance, relative to the drawing (e.g. the standing foot lifts, the
 *          raised foot comes down, the head leans over it); `rise` is how far it lifts mid-hop
 * Knobs: every, hopTime (s in the air), and each part's shift and rise. Slider: Bounciness.
 */
function hopPins({ parts, every = 1.4, hopTime = 0.38 }) {
  // how far into the other stance (0 = as drawn, 1 = the other), and how high it is (0..1)
  const state = c => {
    const n = Math.floor(c.hop / every), u = Math.min(1, phase(c.hop, every) / hopTime);
    const to = n % 2 ? 1 : 0;
    return { w: 1 - to + (2 * to - 1) * ease(u), up: u < 1 ? Math.sin(Math.PI * u) : 0 };
  };
  const spring = m => 0.5 + m.bouncy; // 1 at the default mood: how high it hops
  return {
    pins: parts.map(part => ({
      name: part.name, at: part.at, radius: part.radius,
      move: (c, m) => {
        const { w, up } = state(c);
        return [part.shift[0] * w, part.shift[1] * w - (part.rise ?? 0) * up * spring(m)];
      },
    })),
    moods: { bouncy: { label: 'Bounciness', value: 0.5 } },
    clocks: { hop: m => 0.5 + m.bouncy }, // hops come quicker
  };
}

/**
 * Swimming: a wave travels from head to tail, each point along the spine swaying `amp` px
 * across the body (along `across`, default sideways), a beat of `period` s, each point `lag`
 * radians behind the one before; so the tail swishes most. With `drift`, the whole fish also
 * glides `amount` px side to side over `period` s, its head leading into each turn by `lean` px.
 *   spine: [{ at: [x, y], radius, amp, across?: [x, y] }]  head first
 *   drift: { at: [x, y], core, amount, period, lean }  `core` should cover the whole fish
 * With `swish`, every `every` s the tail fin also swings side to side about `pivot` (its
 * base), up to `angle` degrees each way, `hz` swings a second for `len` s:
 *   swish: { pivot: [x, y], angle, every, len, hz, pins: [{ at: [x, y], radius }] }  along the fin
 * Slider: Liveliness (quicker beat, bigger sway, swishes come sooner).
 */
function swimPins({ spine, period = 1.6, lag = 0.9, drift, swish }) {
  const pins = spine.map((p, i) => {
    const across = norm(p.across ?? [1, 0]);
    return {
      name: i ? `spine ${i + 1}` : 'head', at: p.at, radius: p.radius,
      move: (c, m) => {
        const v = p.amp * (0.6 + 0.8 * m.lively) * Math.sin(TAU * c.swim / period - i * lag);
        const lead = i === 0 && drift ? (drift.lean ?? 0) * Math.cos(TAU * c.t / (drift.period ?? 9)) : 0;
        return [across[0] * v + lead, across[1] * v];
      },
    };
  });
  if (swish) {
    const { pivot, angle = 16, every = 5, len = 1.4, hz = 2.2 } = swish;
    swish.pins.forEach((p, i) => pins.push({
      name: `swish ${i + 1}`, at: p.at, radius: p.radius,
      move: (c, m) => {
        const [e] = burst(c.swim, every, len);
        if (!e) return [0, 0];
        // turn this point about the fin's base
        const a = angle * Math.PI / 180 * (0.6 + 0.8 * m.lively) * e * Math.sin(TAU * hz * c.t);
        const dx = p.at[0] - pivot[0], dy = p.at[1] - pivot[1];
        const cos = Math.cos(a), sin = Math.sin(a);
        return [pivot[0] + cos * dx - sin * dy - p.at[0], pivot[1] + sin * dx + cos * dy - p.at[1]];
      },
    }));
  }
  if (drift) pins.push({
    name: 'glide', at: drift.at, core: drift.core, radius: drift.radius ?? 300,
    move: c => [drift.amount * Math.sin(TAU * c.t / (drift.period ?? 9)), 0],
  });
  return {
    pins,
    moods: { lively: { label: 'Liveliness', value: 0.5 } },
    clocks: { swim: m => 0.6 + 0.8 * m.lively }, // quicker beat
  };
}

// One breath, 0..1 through it: a slow in-breath (slightly negative), a quick snort out to 1,
// and a long settle back.
const SNORT = [[0, 0], [0.45, -0.3], [0.55, 1], [0.75, 0.55], [1, 0]];

/**
 * Breathing out a cloud: every `period` s a slow in-breath draws the cloud in a little toward
 * `from` (the nostrils), then a snort pushes each puff `push` px straight out away from `from`,
 * and it settles back. The puffs also churn gently all the time (`roll` px). With `head`, the
 * head tosses by `toss` px on the snort.
 *   puffs: [{ at: [x, y], radius, push }]   head: { at: [x, y], radius, toss: [dx, dy] }
 * Knobs: period, roll, and the amounts above. Slider: Temper (quicker, harder snorts).
 */
function breathePins({ from, puffs, head, period = 5, roll = 20 }) {
  const out = (c, m) => keyframes(c.breath, period, SNORT) * (0.6 + 0.8 * m.temper);
  const pins = puffs.map((p, i) => {
    const away = norm([p.at[0] - from[0], p.at[1] - from[1]]);
    return {
      name: `puff ${i + 1}`, at: p.at, radius: p.radius,
      move: (c, m) => {
        const b = out(c, m) * p.push, w = TAU * c.t / 6 + i * 2.1;
        return [away[0] * b + roll * Math.cos(w), away[1] * b + roll * Math.sin(w)];
      },
    };
  });
  if (head) pins.push({
    name: 'head', at: head.at, radius: head.radius,
    move: (c, m) => { const b = Math.max(0, out(c, m)); return [head.toss[0] * b, head.toss[1] * b]; },
  });
  return {
    pins,
    moods: { temper: { label: 'Temper', value: 0.5 } },
    clocks: { breath: m => 0.6 + 0.8 * m.temper }, // snorts come quicker
  };
}

/** How hard the wind blows, 0..1: a steady breeze with gusts that build and die away. */
const gusts = t => {
  const g = 0.5 * Math.sin(TAU * t / 7.3) + 0.3 * Math.sin(TAU * t / 3.1 + 1.3) + 0.2 * Math.sin(TAU * t / 1.7 + 2.9);
  return 0.35 + 0.65 * Math.max(0, g);
};

/**
 * Swaying in the wind, which blows toward +x (or -x with `from: 'right'`). Everything leans with
 * the gusts by `give` × `lean` px (trunks low down give little, crowns and fronds most), rocks
 * back and forth a little as it springs against the wind, and fronds also flutter `flutter` px.
 *   parts: [{ name, at: [x, y], radius, give, flutter? }]  leave the bases of trunks unpinned
 * Knobs: lean, rock (fraction of lean the spring adds), and each part's give and flutter.
 * Slider: Wind (stronger, quicker gusts).
 */
function windPins({ parts, lean = 60, rock = 0.25, from = 'left' }) {
  const dir = from === 'right' ? -1 : 1;
  return {
    pins: parts.map((p, i) => ({
      name: p.name ?? `frond ${i + 1}`, at: p.at, radius: p.radius,
      move: (c, m) => {
        const strength = 0.3 + 1.4 * m.wind, g = gusts(c.wind);
        const spring = rock * Math.sin(TAU * c.t / 2.4 + p.give); // higher parts lag a touch
        const dx = lean * p.give * strength * (g + spring);
        const f = (p.flutter ?? 0) * (0.4 + g) * strength;
        return [dir * dx + f * Math.sin(TAU * c.t * 1.4 + i * 1.7), f * 0.6 * Math.sin(TAU * c.t * 1.9 + i * 2.3)];
      },
    })),
    moods: { wind: { label: 'Wind', value: 0.5 } },
    clocks: { wind: m => 0.6 + 0.8 * m.wind }, // gusts come quicker
  };
}
