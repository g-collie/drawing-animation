import { TAU, breath, sigh, taps } from '../engine/motion.js';

// One model in three poses, blue halftone with a navy outline on pink: reclining on one elbow
// with her legs stretched out, perched with her knees bent and her hands resting out to the
// sides, and kneeling on one knee with a hand up to her hair. In the scene she's a single
// character who turns between the poses in that order, at the same cadence as Stretching /
// Thinking.
// All coordinates are pixels in the source drawing (6137 × 4160).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;
const sway = (t, period, offset = 0) => Math.sin(TAU * (t + offset) / period);

export default {
  id: 'leopardskin',
  src: 'figureDrawings/leaopardskin copy.png',
  resolution: 0.3,
  // Standard size: 0.41 where she stands in the vertical middle of the frame (hips at y ~730).
  // baseScale is defined on the floor's middle line (y 1000), so it's a little larger than that.
  baseScale: 0.464,
  anchor: [1848, 2442],       // ground point: under her hips in the reclining pose
  ink: [56, 64, 88],
  fill: [168, 192, 216],       // the blue halftone; its pink dots are the paper showing through
  // Pink paper around her becomes the scene's cream; the blue and navy stay, and so does the pink
  // inside her body (paperInside: 'keep' below).
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'model',
    name: 'Delphine',
    title: 'Leopardskin',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'every spot is a small eclipse',
      'I am patient, like pink',
      "spots don't change, poses do",
      'the hips decide',
      'lounge is a verb',
      'somewhere a leopard is missing me',
      'Iris and I keep a vigil for the floor',
      'the eye rose sees me as I was three poses ago',
      "each spot is a door the crab can't use",
      'my three selves take turns being the dream',
      'perching is the moment before I become furniture',
      "Juno's feet point at the missing leopard",
    ],
    paperInside: 'keep', // her body keeps its pink halftone; only the paper around her turns cream
    moods: {
      boredom: { label: 'Boredom', value: 0.5 },
      restless: { label: 'Restlessness', value: 0.5 },
    },
    clocks: {
      breath: m => 0.8 + 0.4 * m.restless,
      drift: m => 0.6 + 0.8 * m.restless,
      fidget: m => 0.3 + 1.4 * m.restless,
    },
    anchor: [1848, 2442], // ground point for draw order: the floor under her reclining hips
    // same cadence as Stretching / Thinking: the more restless she is, the sooner she moves on
    hold: m => 4 + 12 * (1 - m.restless),
    turnTime: 1.6,
    // Hands, feet and head travel about a third of the way toward the next pose: they start
    // moving 1.2 s before the flip (most of the way there by the time it starts) and finish
    // during it.
    turnReach: 0.35,
    turnMax: 190,
    turnLead: 1.2,
    limbs: [
      { name: 'head', radius: 200, at: { reclining: [1980, 1439], perching: [3287, 1294], kneeling: [4435, 1399] } },
      { name: 'left hand', radius: 150, at: { reclining: [1241, 1967], perching: [2798, 2072], kneeling: [4039, 1544] } },
      { name: 'right hand', radius: 150, at: { reclining: [2600, 2442], perching: [3802, 2033], kneeling: [4726, 2350] } },
      { name: 'left foot', radius: 150, at: { reclining: [330, 2310], perching: [2891, 3168], kneeling: [4726, 2772] } },
      { name: 'right foot', radius: 150, at: { reclining: [871, 2323], perching: [3432, 3128], kneeling: [5650, 2812] } },
    ],

    // Each pose's anchor is her hips, so her hips stay in the same place through every turn
    // (her feet land wherever the pose puts them). Cutouts traced from her outline
    // (tools/trace_cutout.py, ink mode).
    poses: [{
      name: 'reclining',
      anchor: [1716, 2270], // hips
      cutout: [
        [2736, 2424], [2729, 2399], [2685, 2368], [2550, 2360], [2524, 2340], [2481, 2270], [2404, 2085], [2327, 1989],
        [2298, 1806], [2259, 1714], [2198, 1646], [2127, 1612], [2091, 1570], [2094, 1520], [2147, 1446], [2147, 1413],
        [2104, 1314], [2055, 1285], [1959, 1268], [1878, 1277], [1827, 1322], [1818, 1368], [1789, 1420], [1836, 1555],
        [1803, 1654], [1758, 1684], [1764, 1741], [1690, 1821], [1650, 1840], [1534, 1842], [1411, 1875], [1188, 1866],
        [949, 1933], [825, 1989], [589, 2137], [523, 2142], [405, 2219], [294, 2251], [275, 2273], [266, 2331],
        [283, 2369], [315, 2374], [370, 2361], [447, 2311], [545, 2323], [619, 2257], [693, 2242], [783, 2243],
        [819, 2264], [815, 2317], [831, 2368], [959, 2407], [1514, 2412], [1796, 2385], [1875, 2361], [1907, 2339],
        [1930, 2264], [2023, 2172], [2116, 1995], [2148, 1975], [2176, 1991], [2200, 2062], [2259, 2166], [2378, 2330],
        [2405, 2414], [2427, 2444], [2536, 2504], [2569, 2507], [2608, 2472], [2693, 2482],
      ],
      pins: [
        // chest rises with each breath; the head turns slowly and tips back on a sigh
        { name: 'chest', at: [2006, 1822], radius: 260, move: (c, m) => {
          const L = breath(c.breath) + 1.4 * sigh(c.breath, 13, 4) * lazy(m);
          return [-8 * L, -22 * L];
        } },
        { name: 'head', at: [1967, 1439], radius: 200, move: (c, m) => {
          const s = sigh(c.breath, 13, 4) * lazy(m);
          return [30 * sway(c.drift, 11) * lazy(m) + 18 * s, -10 * s];
        } },
        // the outstretched foot flexes; the hand on her thigh strokes it now and then
        { name: 'top foot', at: [330, 2310], radius: 140, move: (c, m) => {
          const w = taps(c.fidget, 6, 1, 3, 0.5) * fidgety(m);
          return [-10 * w, -30 * w];
        } },
        { name: 'fingers', at: [1241, 1967], radius: 120, move: (c, m) => {
          const w = taps(c.fidget, 8, 4, 2, 0.8) * fidgety(m);
          return [-30 * w, 6 * w];
        } },
        { name: 'top knee', at: [1109, 2033], radius: 220, move: (c, m) => [0, -14 * (0.5 + 0.5 * sway(c.drift, 9)) * lazy(m)] },
        { name: 'hips', at: [1716, 2270], radius: 260, move: (c, m) => [10 * sway(c.drift, 9, 2) * lazy(m), 0] },
      ],
    }, {
      name: 'perching',
      anchor: [3300, 2191], // hips
      cutout: [
        [3369, 1151], [3279, 1143], [3211, 1160], [3183, 1182], [3157, 1256], [3211, 1420], [3208, 1446], [3112, 1484],
        [3078, 1525], [3057, 1567], [3033, 1704], [2984, 1774], [2901, 2002], [2733, 2040], [2703, 2063], [2720, 2090],
        [2794, 2121], [2957, 2105], [2989, 2132], [2943, 2272], [2913, 2419], [2865, 2549], [2842, 2777], [2852, 2897],
        [2826, 2996], [2827, 3069], [2797, 3156], [2823, 3207], [2860, 3223], [2937, 3222], [2958, 3201], [2951, 3076],
        [2960, 3023], [2943, 2940], [3079, 2588], [3082, 2420], [3194, 2281], [3229, 2254], [3257, 2260], [3288, 2345],
        [3290, 2442], [3322, 2524], [3326, 2599], [3423, 2899], [3416, 2932], [3363, 2988], [3286, 3102], [3283, 3136],
        [3310, 3165], [3379, 3183], [3479, 3158], [3509, 3112], [3581, 3055], [3602, 2987], [3579, 2939], [3584, 2886],
        [3563, 2828], [3561, 2627], [3539, 2535], [3461, 2416], [3456, 2372], [3523, 2264], [3530, 2191], [3588, 2064],
        [3729, 2067], [3784, 2085], [3814, 2073], [3847, 2078], [3882, 2036], [3867, 2005], [3817, 1977], [3712, 1986],
        [3683, 1969], [3640, 1740], [3644, 1715], [3678, 1681], [3622, 1635], [3610, 1513], [3549, 1455], [3469, 1442],
        [3449, 1427], [3446, 1402], [3477, 1340], [3469, 1249], [3412, 1176],
      ],
      pins: [
        { name: 'chest', at: [3326, 1690], radius: 260, move: (c, m) => {
          const L = breath(c.breath) + 1.4 * sigh(c.breath, 13, 4) * lazy(m);
          return [0, -20 * L];
        } },
        // looks around the room
        { name: 'head', at: [3287, 1294], radius: 200, move: (c, m) => {
          const s = sigh(c.breath, 13, 4) * lazy(m);
          return [34 * sway(c.drift, 10) * lazy(m), 12 * s];
        } },
        // weight shifts from foot to foot; knees follow
        { name: 'hips', at: [3300, 2191], radius: 300, move: (c, m) => [30 * sway(c.drift, 8) * lazy(m), 0] },
        { name: 'left knee', at: [3010, 2614], radius: 240, move: (c, m) => [14 * sway(c.drift, 8) * lazy(m), 0] },
        { name: 'right knee', at: [3485, 2614], radius: 240, move: (c, m) => [14 * sway(c.drift, 8) * lazy(m), 0] },
        // hands drum on whatever she's perched on, out of step with each other
        { name: 'left hand', at: [2798, 2072], radius: 120, move: (c, m) => {
          const w = taps(c.fidget, 7, 2, 4, 0.3) * fidgety(m);
          return [0, -22 * w];
        } },
        { name: 'right hand', at: [3802, 2033], radius: 120, move: (c, m) => {
          const w = taps(c.fidget, 7, 5.5, 4, 0.3) * fidgety(m);
          return [0, -22 * w];
        } },
      ],
    }, {
      name: 'kneeling',
      anchor: [4488, 2165], // hips
      cutout: [
        [4005, 1517], [3986, 1558], [4025, 1604], [4092, 1623], [4271, 1644], [4299, 1660], [4315, 1700], [4311, 1724],
        [4276, 1770], [4276, 1795], [4326, 1856], [4348, 2031], [4395, 2156], [4173, 2315], [4148, 2341], [4127, 2400],
        [4128, 2436], [4147, 2475], [4187, 2499], [4253, 2567], [4329, 2600], [4640, 2651], [4654, 2669], [4681, 2800],
        [4696, 2812], [4830, 2833], [5051, 2794], [5245, 2782], [5322, 2787], [5412, 2837], [5450, 2818], [5556, 2854],
        [5620, 2854], [5647, 2866], [5685, 2852], [5700, 2809], [5694, 2792], [5658, 2755], [5648, 2721], [5586, 2663],
        [5491, 2654], [5460, 2633], [5429, 2645], [5396, 2631], [5307, 2652], [5195, 2612], [5047, 2598], [5012, 2569],
        [4984, 2600], [4941, 2606], [4917, 2580], [4921, 2559], [4945, 2538], [4939, 2521], [4923, 2521], [4892, 2559],
        [4856, 2544], [4850, 2515], [4881, 2374], [4881, 2251], [4821, 2048], [4837, 1919], [4827, 1863], [4742, 1596],
        [4718, 1556], [4673, 1531], [4604, 1528], [4569, 1507], [4565, 1486], [4590, 1406], [4546, 1292], [4500, 1238],
        [4470, 1226], [4379, 1238], [4328, 1285], [4280, 1303], [4144, 1407], [4107, 1421], [4083, 1464],
      ],
      pins: [
        { name: 'chest', at: [4488, 1742], radius: 240, move: (c, m) => {
          const L = breath(c.breath) + 1.4 * sigh(c.breath, 13, 4) * lazy(m);
          return [0, -20 * L];
        } },
        // pushes her hair back: the raised hand sweeps, the head tilts into it
        { name: 'raised hand', at: [4118, 1544], radius: 160, move: (c, m) => {
          const w = taps(c.fidget, 9, 3, 1, 1.6) * fidgety(m);
          return [40 * w, -16 * w];
        } },
        { name: 'head', at: [4435, 1399], radius: 190, move: (c, m) => {
          const w = taps(c.fidget, 9, 3, 1, 1.6) * fidgety(m);
          return [20 * sway(c.drift, 12) * lazy(m) - 14 * w, 8 * w];
        } },
        { name: 'hips', at: [4488, 2165], radius: 240, move: (c, m) => [14 * sway(c.drift, 10) * lazy(m), 0] },
        { name: 'hand on knee', at: [4726, 2350], radius: 110, move: (c, m) => {
          const w = taps(c.fidget, 6, 1, 3, 0.35) * fidgety(m);
          return [6 * w, -16 * w];
        } },
        // toes of the stretched-back foot flex
        { name: 'back foot', at: [5650, 2812], radius: 130, move: (c, m) => {
          const w = taps(c.fidget, 5, 2.5, 2, 0.6) * fidgety(m);
          return [8 * w, -26 * w];
        } },
      ],
    }],
  }],
};
