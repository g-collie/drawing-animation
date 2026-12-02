import { TAU, breath, sigh, taps } from '../engine/motion.js';

// A woman seen from behind, coral-red with sketchy black line on near-black: one leg planted,
// the other bent with the foot lifted behind her as if mid-step, one arm hanging, head turned
// to her shoulder, hair pinned up with a stick. To her left, an abstract coral script.
// In the scene the script is her other state: now and then she flickers into it for a moment,
// an unbounded scrawl where her body was, and flickers back.
// All coordinates are pixels in the source drawing (2062 × 1804).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;
const sway = (t, period, offset = 0) => Math.sin(TAU * (t + offset) / period);

export default {
  id: 'composition01',
  src: 'figureDrawings/composition01 copy.png',
  baseScale: 0.68,       // scale at the middle line of the floor
  anchor: [1190, 1520],  // ground point: her planted foot
  ink: [0, 0, 0],
  fill: [[204, 90, 84], [252, 132, 120], [138, 250, 168]], // body, scribble, the scribble's green flecks
  // Near-black paper becomes the scene's cream inside her body, and transparent around the script.
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'stepping',
    name: 'Rosa',
    title: 'Stepping',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'half of me is handwriting',
      'every step is a sentence',
      'I was a word once',
      'mind the gap between letters',
      'I keep stepping into myself',
      'ink remembers',
      "what's the next word?",
      "Clara's turning is a word with no vowels",
      "the glyph is what I say when I'm gone",
      "Iris's quote is reading me back",
      'each step erases its author',
      'I flicker so the ink can breathe',
      'Anahera and Nadia: one knot, untied twice',
    ],
    moods: {
      boredom: { label: 'Boredom', value: 0.5 },
      restless: { label: 'Restlessness', value: 0.5 },
    },
    clocks: {
      breath: m => 0.8 + 0.4 * m.restless,
      drift: m => 0.6 + 0.8 * m.restless,
      fidget: m => 0.3 + 1.4 * m.restless,
    },
    // Flicker, not turn: the script fades in through a couple of soft pulses with a slight
    // jitter, about half a second, and the same on the way back.
    transition: 'flicker',
    turnTime: 0.5,

    poses: [{
      name: 'figure',
      anchor: [1330, 1520], // centre of her body, at the floor
      // she stays herself for a good while; restlessness makes the flickers come sooner
      hold: m => (5 + 12 * Math.random()) * (1.4 - 0.8 * m.restless),
      // Traced by fill colour (tools/trace_cutout.py --figure-color 204,90,84 --outline 14 --margin 10).
      cutout: [
        [1346, 295], [1304, 330], [1316, 378], [1342, 393], [1340, 405], [1316, 408], [1296, 389], [1235, 382],
        [1203, 395], [1165, 467], [1162, 507], [1107, 653], [1096, 884], [1122, 1026], [1160, 1136], [1152, 1278],
        [1166, 1293], [1173, 1393], [1192, 1461], [1137, 1481], [1128, 1513], [1217, 1571], [1244, 1565], [1259, 1541],
        [1259, 1504], [1240, 1470], [1266, 1316], [1262, 1176], [1245, 1139], [1243, 1033], [1253, 1009], [1243, 983],
        [1278, 907], [1314, 897], [1369, 1070], [1372, 1143], [1413, 1151], [1452, 1108], [1417, 1054], [1434, 1008],
        [1413, 875], [1425, 830], [1402, 799], [1425, 744], [1399, 697], [1425, 656], [1450, 765], [1449, 813],
        [1516, 950], [1512, 1008], [1563, 1061], [1581, 1052], [1598, 1010], [1599, 975], [1534, 770], [1510, 551],
        [1482, 482], [1524, 403], [1526, 373], [1478, 327], [1422, 316], [1377, 333], [1369, 306],
      ],
      pins: [
        // lifted foot bobs as if she's deciding whether to take the step
        { name: 'foot', at: [1410, 1118], radius: 80, move: (c, m) => {
          const w = taps(c.fidget, 4.5, 0, 2, 0.9) * fidgety(m);
          return [6 * w, -22 * w];
        } },
        { name: 'bent knee', at: [1359, 967], radius: 110, move: (c, m) => {
          const w = taps(c.fidget, 4.5, 0, 2, 0.9) * fidgety(m);
          return [3 * w, -10 * w];
        } },
        // weight settles over the planted leg and back
        { name: 'hips', at: [1259, 846], radius: 200, move: (c, m) => [14 * sway(c.drift, 9) * lazy(m), 0] },
        { name: 'standing knee', at: [1218, 1158], radius: 120, move: (c, m) => [5 * sway(c.drift, 9) * lazy(m), 0] },
        // hanging arm swings loosely
        { name: 'elbow', at: [1480, 765], radius: 110, move: (c, m) => [8 * sway(c.drift, 6, 0.3) * lazy(m), 0] },
        { name: 'fist', at: [1556, 1007], radius: 90, move: (c, m) => [18 * sway(c.drift, 6) * lazy(m), -4 * Math.abs(sway(c.drift, 6))] },
        // back rises with each breath; head turns a little and drops on a sigh
        { name: 'back', at: [1309, 564], radius: 180, move: (c, m) => {
          const L = breath(c.breath, 4.6) + 1.4 * sigh(c.breath, 13, 7) * lazy(m);
          return [0, -7 * L];
        } },
        { name: 'head', at: [1460, 423], radius: 90, move: (c, m) => {
          const s = sigh(c.breath, 13, 7) * lazy(m);
          return [10 * sway(c.drift, 10, 1) * lazy(m) + 4 * s, 8 * s];
        } },
        { name: 'hair stick', at: [1339, 352], radius: 50, move: (c, m) => {
          const s = sigh(c.breath, 13, 7) * lazy(m);
          return [10 * sway(c.drift, 10, 1) * lazy(m) + 6 * s, 6 * s];
        } },
      ],
    }, {
      name: 'script',
      paper: 'clear',       // only the strokes show; no body behind them
      anchor: [690, 1433],  // bottom-centre of the script, so it rises from where she stood
      // only ever a flash
      hold: () => 0.35 + 0.6 * Math.random(),
      // A loose hull around the script; its paper is transparent so the hull can be loose.
      cutout: [
        [677, 302], [569, 343], [358, 475], [343, 493], [342, 514], [400, 738], [559, 1095], [669, 1270],
        [798, 1436], [829, 1453], [915, 1421], [932, 1402], [1037, 433], [906, 300], [817, 293],
      ],
      // the script squirms while it's out: loops whip sideways, drips shiver
      pins: [
        { name: 'loops', at: [705, 423], radius: 220, move: c => [22 * sway(c.t, 1.3), 6 * sway(c.t, 0.9, 0.3)] },
        { name: 'right loop', at: [906, 433], radius: 150, move: c => [18 * sway(c.t, 1.1, 0.4), 0] },
        { name: 'long stroke', at: [453, 503], radius: 150, move: c => [-20 * sway(c.t, 1.2, 0.2), 6 * sway(c.t, 1)] },
        { name: 'middle', at: [604, 805], radius: 160, move: c => [12 * sway(c.t, 1.4, 0.7), 0] },
        { name: 'drip 1', at: [695, 1158], radius: 140, move: c => [10 * sway(c.t, 0.8, 0.1), 10 * sway(c.t, 0.7)] },
        { name: 'drip 2', at: [826, 1309], radius: 140, move: c => [12 * sway(c.t, 0.9, 0.5), 10 * sway(c.t, 0.6, 0.2)] },
      ],
    }],
  }],
};
