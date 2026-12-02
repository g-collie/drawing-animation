import { TAU, breath, sigh, taps, keyframes } from '../engine/motion.js';

// "Legs up": a figure seen from above, lying on her back with her knees raised, one hand
// on her belly and the other tucked under her head. Blue line on dark green.
// All coordinates are pixels in the source drawing (3644 × 4214).

const lazy = m => 0.3 + 1.4 * m.boredom;
const fidgety = m => 0.4 + 1.2 * m.restless;

// Knees drift together to one side, hang there, drift back. -1..1
const legSway = t => keyframes(t, 12, [[0, -1], [0.2, -1], [0.45, 1], [0.7, 1], [1, -1]]);

export default {
  id: 'lifeDraw05',
  src: 'figureDrawings/lifeDraw05 copy.png',
  resolution: 0.35,  // the source is large; work at about a third of its size
  baseScale: 0.27,       // scale at the middle line of the floor
  anchor: [1790, 2058],  // ground point: she lies flat, so the middle of her body
  ink: [108, 157, 224],
  // Swap the dark green paper for the scene's paper so she sits on the same floor as
  // everyone else; keep her own blue line. Set ink: true to redraw her in the scene's ink.
  adapt: { paper: true, ink: false },

  characters: [{
    id: 'legsUp',
    name: 'Juno',
    title: 'Legs up',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'the ceiling is the floor now',
      'gravity is a rumour',
      'my feet are thinking',
      'upside down is a kind of rest',
      "the blood rushes, I don't",
      'the sky is under me',
      'Iris and I are one sentence, said lying down',
      "from here, Anahera's spiral unwinds the other way",
      'the floor is only a rumour the ceiling spreads',
      'the palms grow down into my sky',
      'to lie still is to orbit politely',
      "Delphine's spots are the stars I sleep under",
    ],

    // Traced automatically: ink dilated to close gaps, flood-filled from the border,
    // then eroded back to about 14px of margin.
    cutout: [
      [2172, 584], [2120, 609], [2032, 709], [1999, 698], [1980, 619], [1929, 579], [1765, 597], [1703, 649],
      [1632, 794], [1587, 953], [1497, 1354], [1461, 1607], [1414, 1774], [1393, 2003], [1375, 2057], [1353, 2074],
      [1287, 2086], [1158, 2182], [982, 2280], [782, 2457], [761, 2509], [774, 2568], [804, 2620], [938, 2791],
      [1011, 2815], [1166, 2822], [1344, 2881], [1356, 2935], [1308, 2968], [1313, 3009], [1294, 3038], [1292, 3083],
      [1310, 3166], [1406, 3290], [1491, 3351], [1539, 3354], [1623, 3384], [1690, 3385], [1774, 3493], [1829, 3498],
      [1934, 3538], [2013, 3531], [2148, 3417], [2197, 3413], [2264, 3373], [2703, 3183], [2782, 3125], [2820, 3033],
      [2810, 3004], [2692, 2902], [2592, 2846], [2101, 2717], [2012, 2683], [1982, 2655], [2014, 2559], [1996, 2441],
      [2019, 2316], [2203, 2203], [2255, 2137], [2311, 2005], [2320, 1858], [2307, 1801], [2268, 1725], [2254, 1589],
      [2445, 1387], [2416, 1317], [2362, 1277], [2345, 1214], [2323, 1016], [2328, 890], [2289, 684], [2250, 622],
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

    pins: [
      // raised knees rock lazily side to side together, and knock now and then
      { name: 'left knee', at: [1830, 640], radius: 230, move: (c, m) => {
        const knock = taps(c.fidget, 9, 2, 2, 0.5) * fidgety(m);
        return [60 * legSway(c.drift) * lazy(m) + 22 * knock, 0];
      } },
      { name: 'right knee', at: [2170, 660], radius: 230, move: (c, m) => {
        const knock = taps(c.fidget, 9, 2, 2, 0.5) * fidgety(m);
        return [60 * legSway(c.drift) * lazy(m) - 22 * knock, 0];
      } },
      { name: 'left thigh', at: [1700, 1250], radius: 200, move: (c, m) => [28 * legSway(c.drift) * lazy(m), 0] },
      { name: 'right thigh', at: [2150, 1250], radius: 200, move: (c, m) => [28 * legSway(c.drift) * lazy(m), 0] },
      // hooked foot flexes in little bursts
      { name: 'foot', at: [2380, 1420], radius: 100, move: (c, m) => {
        const w = taps(c.fidget, 6.5, 3, 3, 0.5) * fidgety(m);
        return [22 * w, -18 * w];
      } },
      // seen from above, a breath swells the ribcage toward the head and draws the belly in
      { name: 'chest', at: [1650, 2420], radius: 300, move: (c, m) => {
        const L = breath(c.breath, 5) + 2 * lazy(m) * sigh(c.breath, 15, 4);
        return [-6 * L, 14 * L];
      } },
      { name: 'belly', at: [1770, 2000], radius: 260, move: (c, m) => {
        const L = breath(c.breath, 5) + 1.5 * lazy(m) * sigh(c.breath, 15, 4);
        return [0, -8 * L];
      } },
      { name: 'elbow', at: [830, 2520], radius: 160, move: (c, m) => [-10 * breath(c.breath, 5), 0] },
      // head rolls slowly, tips back on a sigh
      { name: 'head', at: [1570, 3020], radius: 230, move: (c, m) => {
        const a = lazy(m), s = sigh(c.breath, 15, 4), w = TAU * c.drift / 11;
        return [a * (24 * Math.sin(w)), a * (10 * Math.sin(w + 0.8) + 14 * s)];
      } },
      // hand on the belly drums; hand under the head scratches now and then
      { name: 'fingers', at: [1540, 2110], radius: 80, move: (c, m) => {
        const w = taps(c.fidget, 7, 5, 4, 0.3) * fidgety(m);
        return [6 * w, -14 * w];
      } },
      { name: 'hand', at: [1950, 3360], radius: 120, move: (c, m) => {
        const w = taps(c.fidget, 11, 8, 3, 0.4) * fidgety(m);
        return [12 * w, -8 * w];
      } },
    ],
  }],
};
