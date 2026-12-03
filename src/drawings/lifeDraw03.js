import { TAU, breath, sigh, taps, keyframes } from '../engine/motion.js';

// One man, drawn twice in slate-blue line on mauve: standing tall with a hand at his hip, and
// sitting on the floor with one knee up, an arm stretched out (in the drawing it rests on his
// own standing leg) and looking up. He holds one pose a while, then turns into the other.
// All coordinates are pixels in the source drawing (3537 × 4826).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;

// Now and then he looks: up from the floor when sitting, down at it when standing. 0..1
const look = t => keyframes(t, 14, [[0, 0], [0.3, 0], [0.36, 1], [0.62, 1], [0.7, 0], [1, 0]]);

export default {
  id: 'lifeDraw03',
  src: 'figureDrawings/lifeDraw03.png',
  resolution: 0.3,      // the source is large; work at under a third of its size
  baseScale: 0.27,      // scale at the middle line of the floor (standing, he's ~920 tall)
  anchor: [2510, 4000], // ground point: between his feet when standing
  ink: [86, 111, 117],
  // Mauve paper becomes the scene's cream; the slate line stays.
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'theo',
    name: 'Theo',
    title: 'Standing / Sitting',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'standing is a long way of falling',
      'sitting is standing that got tired of the view',
      'I keep leaving myself on the floor',
      'my other pose is still warm',
      'from the floor, I look up at where I was',
      'one body, one shadow, no lamp',
      'mauve is the colour of almost',
      'the floor and the ceiling take turns with me',
      'Iris lies down on behalf of everyone',
      'the koru are a conversation I overheard',
      "Clara turned once and I've waited since",
      "Juno's sky is my floor",
    ],

    moods: {
      boredom: { label: 'Boredom', value: 0.5 },
      restless: { label: 'Restlessness', value: 0.5 },
    },
    clocks: {
      breath: m => 0.8 + 0.4 * m.restless,
      look: m => 0.6 + 0.8 * m.restless,
      fidget: m => 0.3 + 1.4 * m.restless,
    },

    // the more restless he is, the sooner he sits down or gets up
    hold: m => 5 + 12 * (1 - m.restless),
    turnTime: 1.6,
    // As he turns, his head and hand travel about a third of the way toward where they are in
    // the other pose (at most 240 source px), starting a moment before the flip, so it reads
    // as sitting down or getting up rather than a cut.
    turnReach: 0.35,
    turnMax: 240,
    turnLead: 1,
    limbs: [
      { name: 'head', radius: 200, at: { standing: [2330, 880], sitting: [1020, 2480] } },
      { name: 'hand', radius: 140, at: { standing: [2790, 2150], sitting: [1230, 3400] } },
    ],

    poses: [
      {
        name: 'standing',
        anchor: [2510, 4000], // between his feet
        // Traced automatically, then split from the sitting pose along the paper between his
        // standing leg and the sitting pose's shin (they touch in the drawing).
        cutout: [
          [2225, 712], [2181, 838], [2180, 901], [2207, 950], [2205, 992], [2186, 1014], [2065, 1067], [2036, 1118],
          [2064, 1238], [2048, 1451], [2070, 1507], [2032, 1815], [2061, 1958], [2003, 2123], [1986, 2220], [1979, 2380],
          [1956, 2428], [1983, 2471], [1993, 2548], [1988, 2570], [2041, 2788], [2060, 3287], [2080, 3417], [2173, 3590],
          [2181, 3648], [2111, 3700], [2050, 3761], [2020, 3814], [2015, 3851], [2023, 3904], [2144, 3961], [2198, 3958],
          [2410, 3676], [2411, 3604], [2370, 3509], [2334, 3312], [2342, 3164], [2333, 3100], [2350, 3030], [2351, 2920],
          [2296, 2770], [2336, 2674], [2348, 2557], [2390, 2529], [2429, 2551], [2479, 2692], [2570, 2836], [2576, 2985],
          [2854, 3567], [2859, 3628], [2827, 3760], [2858, 3838], [2824, 3985], [2837, 4040], [2868, 4098], [2898, 4116],
          [2943, 4102], [3005, 4109], [3088, 4068], [3071, 4014], [3088, 3892], [3068, 3726], [3080, 3664], [3070, 3575],
          [2993, 3306], [2921, 2947], [2878, 2837], [2794, 2410], [2741, 2267], [2751, 2227], [2745, 2176], [2859, 2021],
          [2890, 1955], [2897, 1898], [2858, 1807], [2771, 1487], [2652, 1207], [2568, 1113], [2446, 1046], [2426, 1023],
          [2437, 919], [2483, 868], [2479, 819], [2498, 782], [2493, 760], [2435, 716], [2368, 694],
        ],
        pins: [
          // breathes, shifts his weight, glances down now and then, fingers tap at his hip
          { name: 'head', at: [2330, 880], radius: 200, move: (c, m) => {
            const d = look(c.look), s = sigh(c.breath, 13, 5) * lazy(m);
            return [-22 * d - 6 * s, 14 * d + 8 * s];
          } },
          { name: 'chest', at: [2350, 1400], radius: 300, move: (c, m) => {
            const L = breath(c.breath, 4.8) + 1.5 * lazy(m) * sigh(c.breath, 13, 5);
            return [0, -12 * L];
          } },
          { name: 'hips', at: [2330, 2200], radius: 320, move: (c, m) => [18 * Math.sin(TAU * c.breath / 11) * lazy(m), 0] },
          { name: 'hand on hip', at: [2790, 2150], radius: 130, move: (c, m) => {
            const w = taps(c.fidget, 7, 2, 3, 0.35) * fidgety(m);
            return [10 * w, -8 * w];
          } },
          { name: 'back knee', at: [2850, 3050], radius: 220, move: (c, m) => [10 * Math.sin(TAU * c.breath / 11) * lazy(m), 0] },
        ],
      },
      {
        name: 'sitting',
        anchor: [1250, 3990], // the floor under where he sits
        cutout: [
          [851, 2260], [816, 2307], [785, 2321], [760, 2372], [757, 2421], [788, 2465], [807, 2531], [801, 2562],
          [771, 2583], [648, 2589], [591, 2612], [569, 2645], [557, 2698], [561, 2775], [630, 2986], [635, 3049],
          [591, 3565], [592, 3732], [573, 3764], [528, 3784], [418, 3794], [396, 3854], [400, 3911], [459, 3951],
          [482, 3994], [600, 3995], [647, 3979], [685, 3926], [732, 3890], [866, 3909], [900, 3900], [899, 3861],
          [832, 3829], [750, 3721], [717, 3646], [791, 3333], [833, 3305], [860, 3314], [877, 3337], [911, 3446],
          [1077, 3833], [1139, 3934], [1177, 3963], [1358, 4013], [1464, 4014], [1559, 3994], [1685, 4009], [1783, 3979],
          [1950, 3900], [2001, 3893], [2022, 3903], [2014, 3851], [2019, 3814], [2049, 3761], [2180, 3645], [2172, 3590],
          [2079, 3417], [2059, 3287], [2041, 2797], [1988, 2571], [1984, 2589], [1960, 2606], [1837, 2627], [1777, 2613],
          [1602, 2646], [1456, 2630], [1384, 2641], [1243, 2695], [1181, 2691], [1152, 2659], [1144, 2569], [1155, 2526],
          [1118, 2458], [1112, 2379], [1127, 2331], [1125, 2274], [1104, 2250], [1070, 2241], [931, 2270], [882, 2250],
        ],
        pins: [
          // breathes into his back, looks up now and then, a hand swings, toes tap
          { name: 'head', at: [1020, 2480], radius: 200, move: (c, m) => {
            const u = look(c.look), s = sigh(c.breath, 11, 2) * lazy(m);
            return [14 * u + 4 * s, -22 * u + 6 * s];
          } },
          { name: 'back', at: [650, 3100], radius: 320, move: (c, m) => {
            const L = breath(c.breath, 4.2) + 1.5 * lazy(m) * sigh(c.breath, 11, 2);
            return [-10 * L, -4 * L];
          } },
          { name: 'hanging hand', at: [1230, 3400], radius: 130, move: (c, m) => [16 * Math.sin(TAU * c.breath / 3.3) * fidgety(m), 0] },
          { name: 'raised knee', at: [1820, 2800], radius: 160, move: (c, m) => [0, -8 * breath(c.breath, 4.2)] },
          { name: 'foot', at: [480, 3900], radius: 120, move: (c, m) => {
            const w = taps(c.fidget, 5.5, 1, 2, 0.4) * fidgety(m);
            return [-6 * w, -16 * w];
          } },
        ],
      },
    ],
  }],
};
