import { TAU, breath, sigh, taps } from '../engine/motion.js';

// Two dancers, filled deep red with black outlines, on dark green, threaded through a row of
// black scrolls. Left: twisting, arms crossed at her chest, one leg swept back. Right: seen
// from behind, one arm reaching over her head, one knee lifted.
// All coordinates are pixels in the source drawing (5718 × 4160).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;
const MOODS = () => ({
  boredom: { label: 'Boredom', value: 0.5 },
  restless: { label: 'Restlessness', value: 0.5 },
});
const CLOCKS = {
  breath: m => 0.8 + 0.4 * m.restless,
  drift: m => 0.6 + 0.8 * m.restless,
  fidget: m => 0.3 + 1.4 * m.restless,
};
const sway = (t, period, offset = 0) => Math.sin(TAU * (t + offset) / period);

// A slow wave travels along the scrolls, fading out toward the dancers so the scrolls
// don't kink where they pass behind them.
const scroll = (x, amp, i) => ({
  name: `scroll ${i + 1}`, at: [x, 1865], radius: 350,
  move: c => [0, amp * Math.sin(TAU * c.t / 6 - i * 0.9)],
});

export default {
  id: 'composition03',
  src: 'figureDrawings/composition03 copy.png',
  resolution: 0.3,
  baseScale: 0.28,       // scale at the middle line of the floor
  anchor: [2000, 3560],  // ground point: on the floor between the two dancers
  ink: [0, 0, 0],
  fill: [57, 11, 9],
  // Green paper becomes the scene's cream inside the dancers and transparent around the
  // scrolls; the red and black stay.
  adapt: { paper: true, ink: false },

  backdrop: {
    pins: [scroll(3490, 10, 0), scroll(3994, 25, 1), scroll(4498, 35, 2), scroll(5002, 40, 3)],
  },

  characters: [
    {
      id: 'twisting',
      name: 'Vera',
      title: 'Twisting',
      // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
      thoughts: [
        'unwind, rewind',
        'my hips disagree with my shoulders',
        'the scrolls are listening',
        'a spiral never arrives',
        'twist until it makes sense',
        'red is a temperature',
        'Nadia reaches for what I already wound up',
        'red is the sound a spiral makes',
        'the scrolls are my thoughts, ahead of time',
        'Juno sees the underside of my question',
        'a twist is a straight line, embarrassed',
        'I unwind toward a centre that keeps leaving',
      ],
      // Traced by fill colour (tools/trace_cutout.py --figure-color 57,11,9).
      cutout: [
      [1077, 773], [1008, 790], [958, 839], [937, 876], [920, 962], [939, 1038], [989, 1085], [971, 1158],
      [987, 1252], [1036, 1324], [1090, 1478], [1088, 1523], [1109, 1568], [978, 1678], [936, 1739], [930, 1805],
      [944, 1859], [1007, 1950], [948, 2101], [949, 2274], [912, 2404], [858, 2507], [831, 2625], [852, 2801],
      [956, 3051], [935, 3248], [962, 3281], [1013, 3301], [1077, 3281], [1167, 3201], [1276, 3183], [1360, 3087],
      [1356, 3058], [1333, 3041], [1300, 3041], [1273, 3058], [1132, 3053], [1076, 2852], [1086, 2538], [1134, 2445],
      [1139, 2355], [1213, 2209], [1268, 2301], [1314, 2343], [1347, 2475], [1369, 2491], [1406, 2489], [1430, 2509],
      [1434, 2547], [1407, 2586], [1410, 2618], [1449, 2665], [1614, 2785], [1688, 2869], [1704, 2958], [1736, 3013],
      [1822, 3016], [1910, 3069], [1960, 3078], [2049, 3040], [2078, 2991], [2067, 2952], [2009, 2909], [1912, 2858],
      [1860, 2847], [1748, 2769], [1608, 2542], [1580, 2481], [1578, 2420], [1522, 2337], [1476, 2116], [1454, 2094],
      [1458, 2064], [1417, 1963], [1460, 1769], [1417, 1660], [1414, 1430], [1388, 1359], [1445, 1370], [1523, 1358],
      [1538, 1331], [1528, 1287], [1560, 1258], [1564, 1221], [1404, 1110], [1320, 1085], [1293, 1060], [1237, 1061],
      [1232, 942], [1188, 882], [1187, 836], [1152, 801],
      ],
      moods: MOODS(),
      clocks: CLOCKS,
      pins: [
        // torso winds and unwinds: chest and hips turn against each other
        { name: 'head', at: [1084, 958], radius: 230, move: (c, m) => {
          const s = sigh(c.breath, 12, 3) * lazy(m);
          return [-26 * sway(c.drift, 7, 0.4) * lazy(m) - 10 * s, 14 * s];
        } },
        { name: 'arms', at: [1411, 1260], radius: 200, move: (c, m) => {
          const L = breath(c.breath);
          return [-18 * sway(c.drift, 7, 0.2) * lazy(m), -14 * L];
        } },
        { name: 'chest', at: [1210, 1330], radius: 260, move: (c, m) => {
          const L = breath(c.breath) + 1.4 * sigh(c.breath, 12, 3) * lazy(m);
          return [-20 * sway(c.drift, 7) * lazy(m), -16 * L];
        } },
        { name: 'hips', at: [1109, 1814], radius: 300, move: (c, m) => [24 * sway(c.drift, 7) * lazy(m), 0] },
        { name: 'front knee', at: [995, 2419], radius: 250, move: (c, m) => [8 * sway(c.drift, 7) * lazy(m), 0] },
        // swept-back leg: the foot points and flicks
        { name: 'back knee', at: [1512, 2520], radius: 250, move: (c, m) => [12 * sway(c.drift, 7) * lazy(m), 0] },
        { name: 'back foot', at: [1915, 2974], radius: 170, move: (c, m) => {
          const w = taps(c.fidget, 5, 1.5, 2, 0.6) * fidgety(m);
          return [26 * w, -22 * w];
        } },
      ],
    },
    {
      id: 'reaching',
      name: 'Nadia',
      title: 'Reaching',
      // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
      thoughts: [
        'almost',
        'just one more inch of sky',
        'the ceiling is a suggestion',
        'what am I reaching for?',
        'the arm goes up, the answer stays',
        'keep time, keep time',
        'Vera holds the half of the sky I dropped',
        "the crab's claw and my hand share one intention",
        'the lattice is a window for things that reach',
        'my raised knee is a door left ajar',
        "Juno arrived where I'm going by lying still",
        "the ceiling is the sky's patience",
      ],
      cutout: [
      [3026, 532], [2951, 586], [2915, 594], [2720, 774], [2654, 798], [2634, 833], [2588, 872], [2551, 787],
      [2523, 759], [2482, 745], [2421, 746], [2364, 768], [2269, 851], [2214, 881], [2192, 927], [2205, 969],
      [2227, 977], [2256, 964], [2270, 982], [2266, 1017], [2237, 1060], [2244, 1089], [2313, 1127], [2380, 1125],
      [2249, 1230], [2218, 1290], [2218, 1349], [2240, 1496], [2273, 1561], [2302, 1581], [2371, 1599], [2415, 1588],
      [2413, 1667], [2448, 1777], [2423, 1892], [2325, 2137], [2334, 2354], [2359, 2408], [2593, 2735], [2656, 2859],
      [2635, 2891], [2588, 2921], [2420, 2989], [2405, 3024], [2420, 3049], [2509, 3108], [2548, 3105], [2673, 3053],
      [2677, 3137], [2700, 3226], [2657, 3343], [2609, 3364], [2574, 3401], [2514, 3410], [2425, 3450], [2410, 3493],
      [2429, 3518], [2477, 3527], [2511, 3554], [2584, 3564], [2632, 3555], [2679, 3593], [2716, 3603], [2756, 3591],
      [2786, 3554], [2805, 3490], [2795, 3424], [2868, 3269], [2956, 2939], [2958, 2835], [2931, 2681], [2981, 2428],
      [2957, 2188], [2977, 2076], [3036, 1937], [3037, 1867], [2972, 1683], [2889, 1613], [2861, 1569], [2856, 1514],
      [2892, 1224], [2880, 1100], [2856, 1032], [2911, 948], [3016, 834], [3105, 628], [3091, 556],
      ],
      moods: MOODS(),
      clocks: CLOCKS,
      pins: [
        // raised arm reaches higher on each long breath
        { name: 'hand', at: [3024, 640], radius: 180, move: (c, m) => {
          const s = sigh(c.breath, 10, 6, 2, 2.5) * lazy(m);
          return [18 * s + 8 * sway(c.drift, 8), -40 * s];
        } },
        { name: 'elbow', at: [2772, 832], radius: 200, move: (c, m) => {
          const s = sigh(c.breath, 10, 6, 2, 2.5) * lazy(m);
          return [10 * s + 6 * sway(c.drift, 8), -24 * s];
        } },
        { name: 'head', at: [2394, 907], radius: 230, move: (c, m) => {
          const s = sigh(c.breath, 10, 6, 2, 2.5) * lazy(m);
          return [18 * sway(c.drift, 11, 2) * lazy(m) + 8 * s, -10 * s];
        } },
        { name: 'back', at: [2621, 1330], radius: 300, move: (c, m) => {
          const L = breath(c.breath, 4.6);
          return [10 * sway(c.drift, 8, 0.5) * lazy(m), -12 * L];
        } },
        { name: 'arm', at: [2318, 1411], radius: 180, move: (c, m) => [-10 * breath(c.breath, 4.6), 0] },
        { name: 'hips', at: [2797, 1915], radius: 300, move: (c, m) => [-22 * sway(c.drift, 8) * lazy(m), 0] },
        // lifted leg bobs as if keeping time; standing leg stays planted
        { name: 'knee', at: [2646, 2646], radius: 220, move: (c, m) => {
          const w = taps(c.fidget, 3.2, 0, 2, 0.8) * fidgety(m);
          return [-6 * w, -18 * w];
        } },
        { name: 'foot', at: [2470, 3024], radius: 170, move: (c, m) => {
          const w = taps(c.fidget, 3.2, 0, 2, 0.8) * fidgety(m);
          return [-12 * w, -26 * w];
        } },
        { name: 'standing knee', at: [2772, 2772], radius: 200, move: (c, m) => [-6 * sway(c.drift, 8) * lazy(m), 0] },
      ],
    },
  ],
};
