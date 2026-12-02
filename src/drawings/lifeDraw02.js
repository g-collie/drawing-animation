import { TAU, breath, sigh, taps } from '../engine/motion.js';

// One model drawn twice, dark navy line on slate blue: on the left facing us, stretching
// with her arms folded over her head; on the right seen from behind, one hand on her hip and
// the other at her chin. In the scene she's a single character who turns between the poses.
// All coordinates are pixels in the source drawing (3737 × 3979).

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
// Slow weight shift from one leg to the other. -1..1
const shift = (t, period, offset = 0) => Math.sin(TAU * (t + offset) / period);

export default {
  id: 'lifeDraw02',
  src: 'figureDrawings/lifeDraw02 copy.png',
  resolution: 0.35,
  baseScale: 0.29,        // scale when standing on the middle line of the floor
  anchor: [1040, 3600],   // ground point: between her feet in the stretching pose
  ink: [12, 36, 66],
  // Slate-blue paper becomes the scene's cream; the dark navy line stays.
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'model',
    name: 'Clara',
    title: 'Stretching / Thinking',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'the stretch thinks before I do',
      'my elbows know something',
      'a thought is just a turn of the head',
      'which way was I facing?',
      'the body is a question mark',
      "behind me there's another me",
      'I reach, therefore I am',
      'Rosa is a sentence I almost said',
      'the glyph knows my other name',
      'Iris lies down so the floor can stand',
      'Delphine and I turn on the same hinge, years apart',
      "my back is the wall's face",
      'between my two poses lives a third I never meet',
      "Iris hasn't moved all day. Goals",
    ],
    moods: MOODS(),
    clocks: CLOCKS,
    // the more restless she is, the sooner she turns around
    hold: m => 4 + 12 * (1 - m.restless),
    turnTime: 1.6,
    // As she turns, each limb travels about a third of the way toward where it is in the other
    // pose (at most 240 source px), so the swap reads as a movement: arms come down from over
    // her head toward hip and chin, or rise back up; the back foot draws in or steps out.
    turnReach: 0.35,
    turnMax: 240,
    limbs: [
      { name: 'hands', radius: 160, at: { stretching: [980, 470], thinking: [2660, 770] } },
      { name: 'left elbow', radius: 170, at: { stretching: [870, 530], thinking: [1950, 1055] } },
      { name: 'right elbow', radius: 170, at: { stretching: [1320, 580], thinking: [2770, 1180] } },
      { name: 'head', radius: 180, at: { stretching: [1055, 677], thinking: [2547, 597] } },
      { name: 'left foot', radius: 150, at: { stretching: [870, 3530], thinking: [2310, 3100] } },
      { name: 'right foot', radius: 150, at: { stretching: [1560, 3350], thinking: [3010, 3130] } },
    ],

    poses: [
      {
        name: 'stretching',
        anchor: [1040, 3600], // body's centre line, at the soles of her feet
        cutout: [
        [978, 402], [920, 427], [856, 504], [760, 870], [782, 936], [804, 1200], [835, 1369], [686, 1686],
        [662, 1772], [679, 1986], [718, 2213], [727, 2394], [667, 2603], [651, 2725], [693, 3154], [737, 3308],
        [727, 3415], [786, 3564], [832, 3587], [907, 3600], [984, 3593], [1005, 3568], [997, 3504], [915, 3372],
        [888, 3243], [870, 3208], [865, 3089], [873, 2936], [902, 2744], [904, 2637], [891, 2571], [934, 2429],
        [937, 2322], [983, 2130], [1003, 2115], [1041, 2134], [1092, 2373], [1156, 2492], [1191, 2677], [1296, 2956],
        [1397, 3152], [1406, 3217], [1393, 3290], [1404, 3321], [1450, 3348], [1516, 3352], [1556, 3410], [1647, 3446],
        [1693, 3440], [1714, 3364], [1701, 3300], [1650, 3280], [1603, 3219], [1557, 3187], [1500, 3050], [1391, 2528],
        [1365, 2464], [1337, 2443], [1306, 2367], [1330, 2038], [1306, 1741], [1252, 1586], [1262, 1462], [1227, 1318],
        [1243, 1216], [1239, 1135], [1272, 1070], [1287, 1004], [1231, 953], [1218, 913], [1232, 857], [1344, 689],
        [1367, 620], [1373, 547], [1355, 517], [1236, 508], [1108, 480], [1074, 461], [1052, 416],
        ],
        pins: [
          // every so often a big stretch: elbows reach up and out, hands lift, chest opens
          { name: 'hands', at: [970, 470], radius: 170, move: (c, m) => {
            const s = sigh(c.breath, 14, 5, 2, 3) * lazy(m);
            return [0, -45 * s];
          } },
          { name: 'left elbow', at: [870, 530], radius: 180, move: (c, m) => {
            const s = sigh(c.breath, 14, 5, 2, 3) * lazy(m);
            return [-22 * s, -55 * s];
          } },
          { name: 'right elbow', at: [1320, 580], radius: 180, move: (c, m) => {
            const s = sigh(c.breath, 14, 5, 2, 3) * lazy(m);
            return [22 * s, -50 * s];
          } },
          { name: 'head', at: [1055, 677], radius: 200, move: (c, m) => {
            const s = sigh(c.breath, 14, 5, 2, 3) * lazy(m);
            return [14 * Math.sin(TAU * c.drift / 10) * lazy(m) - 12 * shift(c.drift, 9), -20 * s];
          } },
          { name: 'chest', at: [1055, 1055], radius: 280, move: (c, m) => {
            const L = breath(c.breath) + 1.5 * sigh(c.breath, 14, 5, 2, 3) * lazy(m);
            return [12 * shift(c.drift, 9, -0.6), -14 * L];
          } },
          // weight rocks from leg to leg; hips lead, knees follow partway
          { name: 'hips', at: [1015, 1711], radius: 300, move: (c, m) => [30 * shift(c.drift, 9) * lazy(m), 0] },
          { name: 'left knee', at: [816, 2547], radius: 260, move: (c, m) => [12 * shift(c.drift, 9) * lazy(m), 0] },
          { name: 'right knee', at: [1313, 2547], radius: 260, move: (c, m) => [12 * shift(c.drift, 9) * lazy(m), 0] },
          // toes of the forward foot tap
          { name: 'foot', at: [1552, 3343], radius: 130, move: (c, m) => {
            const w = taps(c.fidget, 6, 2, 3, 0.4) * fidgety(m);
            return [4 * w, -18 * w];
          } },
        ],
      },
      {
        name: 'thinking',
        anchor: [2480, 3199],
        scale: 1.12, // drawn smaller (further back); evens out her height with the other pose
        cutout: [
        [2503, 452], [2472, 463], [2448, 490], [2401, 577], [2403, 696], [2413, 719], [2401, 749], [2302, 778],
        [2038, 903], [1993, 935], [1910, 1037], [1912, 1079], [1933, 1102], [2260, 1222], [2302, 1267], [2320, 1308],
        [2304, 1366], [2180, 1590], [2163, 1685], [2217, 1939], [2223, 2227], [2185, 2314], [2147, 2547], [2156, 2710],
        [2196, 2940], [2164, 3082], [2166, 3120], [2199, 3152], [2265, 3168], [2310, 3132], [2413, 3128], [2465, 3076],
        [2451, 3034], [2325, 2980], [2317, 2906], [2326, 2767], [2381, 2605], [2394, 2447], [2385, 2348], [2413, 2288],
        [2399, 2221], [2442, 2131], [2462, 2054], [2494, 2030], [2524, 2050], [2545, 2144], [2591, 2242], [2610, 2402],
        [2695, 2674], [2754, 2805], [2828, 2901], [2840, 2935], [2840, 3017], [2824, 3068], [2831, 3099], [2858, 3132],
        [2896, 3149], [2974, 3153], [3102, 3196], [3182, 3199], [3236, 3131], [3235, 3101], [3208, 3079], [3152, 3067],
        [3017, 2934], [2951, 2679], [2850, 2366], [2864, 2253], [2839, 2177], [2810, 1863], [2747, 1698], [2761, 1628],
        [2756, 1549], [2713, 1296], [2718, 1269], [2735, 1255], [2798, 1265], [2822, 1257], [2853, 1179], [2820, 997],
        [2774, 854], [2781, 782], [2767, 757], [2696, 700], [2705, 655], [2688, 608], [2700, 566], [2686, 503],
        [2604, 455],
        ],
        pins: [
          // head turns a little as she mulls something over; drops on a sigh
          { name: 'head', at: [2547, 597], radius: 200, move: (c, m) => {
            const s = sigh(c.breath, 16, 9);
            return [16 * Math.sin(TAU * c.drift / 12) * lazy(m), 18 * s * lazy(m)];
          } },
          // fingers at her chin tap while she thinks
          { name: 'chin hand', at: [2660, 770], radius: 110, move: (c, m) => {
            const w = taps(c.fidget, 5, 1, 4, 0.35) * fidgety(m);
            return [10 * w, -12 * w];
          } },
          // back rises with each breath; the bent elbow swings out with it
          { name: 'back', at: [2390, 995], radius: 300, move: (c, m) => {
            const L = breath(c.breath, 4.8) + 1.5 * sigh(c.breath, 16, 9) * lazy(m);
            return [0, -12 * L];
          } },
          { name: 'elbow', at: [1950, 1055], radius: 200, move: (c, m) => {
            const L = breath(c.breath, 4.8) + 1.5 * sigh(c.breath, 16, 9) * lazy(m);
            return [-16 * L, -6 * L];
          } },
          { name: 'hand on hip', at: [2388, 1234], radius: 130, move: (c, m) => {
            const w = taps(c.fidget, 9, 6, 2, 0.5) * fidgety(m);
            return [-6 * w, -8 * w];
          } },
          // hips sway as she settles her weight, out of step with her neighbour
          { name: 'hips', at: [2388, 1671], radius: 300, move: (c, m) => [26 * shift(c.drift, 11, 3) * lazy(m), 0] },
          { name: 'left knee', at: [2248, 2388], radius: 260, move: (c, m) => [10 * shift(c.drift, 11, 3) * lazy(m), 0] },
          { name: 'right knee', at: [2746, 2388], radius: 260, move: (c, m) => [10 * shift(c.drift, 11, 3) * lazy(m), 0] },
          // back heel lifts and drops
          { name: 'heel', at: [2990, 3100], radius: 140, move: (c, m) => {
            const w = taps(c.fidget, 7.5, 4, 2, 0.6) * fidgety(m);
            return [0, -20 * w];
          } },
        ],
      },
    ],
  }],
};
