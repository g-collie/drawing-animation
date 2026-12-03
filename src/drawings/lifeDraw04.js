import { TAU, breath, sigh, taps, keyframes } from '../engine/motion.js';

// One woman, drawn twice in deep magenta line (with an orange glow along it) on salmon: seen
// from behind, one arm stretched out, legs crossed; and, from the waist up, hugging herself with
// her cheek on her own arm. She holds one pose a while, then turns into the other. To the left,
// Greek-key frames and two triangle friezes stay as a transparent backdrop behind her.
// All coordinates are pixels in the source drawing (3589 × 4160).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;

// The outstretched arm rises a little as if testing the air, holds, settles. 0..1
const feel = t => keyframes(t, 10, [[0, 0], [0.25, 0], [0.4, 1], [0.65, 1], [0.85, 0], [1, 0]]);

export default {
  id: 'lifeDraw04',
  src: 'figureDrawings/lifeDraw04.png',
  resolution: 0.3,      // the source is large; work at under a third of its size
  baseScale: 0.26,      // scale at the middle line of the floor (from behind, she's ~880 tall)
  anchor: [2520, 3880], // ground point: between her crossed feet, seen from behind
  ink: [128, 9, 55],
  fill: [232, 104, 8],  // the orange glow along her lines
  // Salmon paper becomes the scene's cream inside her and transparent around the frames.
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'embrace',
    name: 'Odile',
    title: 'Behind / Holding on',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      "I hold myself so the frames don't have to",
      'from behind, I can never see myself hugging',
      'a hug is a circle that forgot to close',
      'the border keeps the wall from spilling',
      'my back has its own opinions',
      'the triangles are counting something',
      'my other pose holds me while I am away',
      "Delphine's pink is my orange, asleep",
      'Anahera twists. I fold',
      'the Greek key opens no door',
      "my arm points at a room that isn't built yet",
      'the eye rose knows which of me is dreaming',
    ],

    anchor: [2520, 3880], // ground point for draw order and dragging: her feet, seen from behind
    moods: {
      boredom: { label: 'Boredom', value: 0.5 },
      restless: { label: 'Restlessness', value: 0.5 },
    },
    clocks: {
      breath: m => 0.8 + 0.4 * m.restless,
      drift: m => 0.6 + 0.8 * m.restless,
      fidget: m => 0.3 + 1.4 * m.restless,
    },

    // the more restless she is, the sooner she turns
    hold: m => 5 + 12 * (1 - m.restless),
    turnTime: 1.6,
    // As she turns, her head and hand travel about a third of the way toward where they are in
    // the other pose (at most 200 source px), starting a moment before the flip.
    turnReach: 0.35,
    turnMax: 200,
    turnLead: 1,
    limbs: [
      { name: 'head', radius: 180, at: { behind: [2350, 1690], hugging: [2600, 780] } },
      { name: 'hand', radius: 150, at: { behind: [3060, 2270], hugging: [2700, 1000] } },
    ],

    // Each pose's anchor is her head, so her head stays in place through a turn: hugging, she's
    // only drawn from the waist up, so her body hangs below it where her shoulders were.
    poses: [
      {
        name: 'behind',
        anchor: [2350, 1690], // head
        // Traced automatically, then split from the hugging pose by hand: they touch where the
        // hug's fingers rest on this pose's hair and its other arm meets the side of the head.
        cutout: [
          [2230, 1473], [2202, 1476], [2202, 1487], [2163, 1539], [2147, 1606], [2191, 1648], [2212, 1714], [2206, 1745],
          [2183, 1764], [2090, 1756], [2057, 1767], [2036, 1789], [2014, 1848], [1961, 2165], [1991, 2326], [1981, 2568],
          [2117, 2926], [2383, 3319], [2401, 3408], [2327, 3616], [2322, 3814], [2305, 3886], [2312, 3910], [2354, 3932],
          [2376, 3921], [2465, 3713], [2540, 3575], [2567, 3554], [2600, 3559], [2854, 3848], [2885, 3845], [2892, 3803],
          [2918, 3769], [2858, 3622], [2817, 3474], [2736, 3350], [2640, 3262], [2708, 2809], [2717, 2647], [2659, 2517],
          [2569, 2445], [2528, 2379], [2514, 2305], [2540, 2280], [2569, 2279], [2646, 2352], [2730, 2364], [3127, 2301],
          [3146, 2262], [3141, 2207], [3124, 2193], [2908, 2243], [2718, 2215], [2634, 2058], [2600, 1907], [2553, 1882],
          [2482, 1881], [2425, 1831], [2433, 1792], [2523, 1709], [2503, 1654], [2507, 1635], [2499, 1641], [2439, 1612],
          [2451, 1542], [2444, 1498], [2372, 1489], [2327, 1563], [2280, 1556], [2271, 1489],
        ],
        pins: [
          // the back breathes, the hips sway, the arm feels the air, the feet shift
          { name: 'head', at: [2350, 1700], radius: 160, move: (c, m) => [8 * Math.sin(TAU * c.drift / 9 + 1), 0] },
          { name: 'back', at: [2380, 2250], radius: 300, move: (c, m) => [0, -10 * breath(c.breath, 4.6)] },
          { name: 'hand', at: [3060, 2270], radius: 170, move: (c, m) => {
            const f = feel(c.drift) * lazy(m);
            return [10 * f, -40 * f + 6 * Math.sin(TAU * c.breath / 3)];
          } },
          { name: 'elbow', at: [2620, 2310], radius: 150, move: (c, m) => [0, -14 * feel(c.drift) * lazy(m)] },
          { name: 'hips', at: [2350, 2800], radius: 300, move: (c, m) => [20 * Math.sin(TAU * c.drift / 9) * lazy(m), 0] },
          { name: 'left foot', at: [2250, 3880], radius: 130, move: (c, m) => {
            const w = taps(c.fidget, 6, 1, 2, 0.4) * fidgety(m);
            return [-8 * w, -14 * w];
          } },
          { name: 'right foot', at: [2800, 3820], radius: 130, move: (c, m) => {
            const w = taps(c.fidget, 8, 4.5, 1, 0.5) * fidgety(m);
            return [10 * w, -12 * w];
          } },
        ],
      },
      {
        name: 'hugging',
        anchor: [2600, 780], // head
        cutout: [
          [2771, 540], [2718, 534], [2547, 552], [2455, 632], [2396, 641], [2374, 681], [2378, 745], [2350, 775],
          [2318, 775], [2218, 710], [2150, 725], [2097, 790], [2073, 932], [1985, 988], [1964, 1063], [1983, 1138],
          [2027, 1181], [2049, 1253], [2200, 1450], [2202, 1475], [2236, 1472], [2270, 1487], [2280, 1555], [2327, 1562],
          [2372, 1488], [2444, 1497], [2452, 1542], [2440, 1612], [2499, 1640], [2645, 1467], [2813, 1242], [2845, 1132],
          [2838, 1076], [2854, 1039], [2818, 933], [2915, 832], [2920, 751], [2870, 623], [2823, 570],
        ],
        pins: [
          // the hug tightens on each breath, her cheek nuzzles into her arm on a sigh
          { name: 'head', at: [2600, 780], radius: 220, move: (c, m) => {
            const s = sigh(c.breath, 12, 4) * lazy(m);
            return [-12 * s + 6 * Math.sin(TAU * c.drift / 9), 16 * s];
          } },
          { name: 'arms', at: [2400, 1100], radius: 260, move: (c, m) => {
            const L = breath(c.breath, 4.6) + 1.4 * lazy(m) * sigh(c.breath, 12, 4);
            return [6 * L, 10 * L];
          } },
          { name: 'elbow', at: [2050, 1100], radius: 140, move: (c, m) => [10 * breath(c.breath, 4.6), 0] },
        ],
      },
    ],
  }],
};
