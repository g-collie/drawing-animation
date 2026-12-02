import { TAU, breath, sigh, taps, keyframes } from '../engine/motion.js';

// "Plant mum": a figure lying on a rug among potted plants, with an Alan Watts quote.
// All coordinates are pixels in the source drawing (1254 × 1460).

// Knee flops lazily to one side, rests, flops back. -1..1
const kneeSway = t => keyframes(t, 16, [[0, -1], [0.3, -1], [0.45, 1], [0.8, 1], [1, -1]]);

// Mood -> multiplier. Both are 1 at the default mood of 0.5.
const lazy = m => 0.3 + 1.4 * m.boredom;     // how big the sighs, lolls and flops are
const fidgety = m => 0.4 + 1.2 * m.restless; // how big the foot and finger fidgets are

export default {
  id: 'plantMum',
  src: 'figureDrawings/plantMum (1) copy.png',

  backdrop: {
    // the plants sway a touch; floor, vases and quote stay still
    pins: [
      { name: 'leaves 1', at: [418, 205], radius: 60, move: c => [4 * Math.sin(TAU * c.t / 6), 0] },
      { name: 'leaves 2', at: [478, 225], radius: 60, move: c => [4 * Math.sin(TAU * c.t / 6 + 0.6), 0] },
      { name: 'leaves 3', at: [535, 205], radius: 60, move: c => [4 * Math.sin(TAU * c.t / 6 + 1.2), 0] },
      { name: 'stems 1', at: [418, 330], radius: 45, move: c => [2.5 * Math.sin(TAU * c.t / 6 + 0.3), 0] },
      { name: 'stems 2', at: [545, 330], radius: 45, move: c => [2.5 * Math.sin(TAU * c.t / 6 + 1.5), 0] },
      { name: 'spikes', at: [600, 275], radius: 45, move: c => [2.5 * Math.sin(TAU * c.t / 7 + 2), 0] },
    ],
  },

  characters: [{
    id: 'mum',
    name: 'Iris',
    title: 'Plant mum',
    // now and then one of these drifts up in a thought bubble (ui/thoughts.js)
    thoughts: [
      'the rug is also lying down',
      'I water them. Who waters me?',
      'the ceiling has no opinions',
      'photosynthesising, slowly',
      'every leaf is a small yes',
      'is the floor holding me, or am I holding it?',
      "roots don't hurry",
      "I am the room's long exhale",
      'Clara turns. The room stays where it was',
      "Rosa's footsteps are written in a language of floors",
      'a palm is the wind remembering itself',
      'Juno and I share one horizon, folded',
      'the eye rose blinks only when no one exists',
      'the bull exhales the weather',
    ],
    anchor: [660, 760], // ground point for draw order: she lies on the rug, so her middle

    // Traced around her body with a few px of margin. Hugs the shoulder, hand and thigh
    // where they touch the pots, so no piece of a pot moves with her.
    cutout: [
      [266, 776], [282, 738], [318, 712], [358, 700], [360, 672], [366, 655], [398, 646], [412, 640],
      [428, 626], [448, 616], [466, 616], [482, 606], [518, 598], [524, 584], [548, 582], [566, 590],
      [588, 590], [652, 561], [666, 530], [681, 500], [697, 475], [716, 450], [733, 426], [748, 412],
      [782, 410], [800, 412], [812, 440], [818, 492], [845, 497], [905, 530], [962, 575], [1000, 592],
      [1042, 594], [1058, 612], [1042, 630], [985, 650], [950, 642], [915, 668], [910, 697], [880, 706],
      [805, 706], [745, 708], [700, 738], [640, 752], [560, 754], [490, 766], [552, 790], [562, 822],
      [530, 852], [420, 852], [330, 850], [308, 838], [300, 812], [278, 800],
    ],

    moods: {
      boredom: { label: 'Boredom', value: 0.5 },
      restless: { label: 'Restlessness', value: 0.5 },
    },

    // Separate clocks so restlessness can speed up fidgets more than breathing.
    clocks: {
      breath: m => 0.8 + 0.4 * m.restless,
      drift: m => 0.6 + 0.8 * m.restless,
      fidget: m => 0.3 + 1.4 * m.restless,
    },

    pins: [
      // chest and belly: breathing plus the occasional big sigh
      { name: 'chest', at: [488, 672], radius: 95, move: (c, m) => {
        const L = breath(c.breath) + 2.2 * lazy(m) * sigh(c.breath);
        return [-0.8 * L, -3.2 * L];
      } },
      { name: 'belly', at: [575, 640], radius: 70, move: (c, m) => {
        const L = breath(c.breath) + 1.6 * lazy(m) * sigh(c.breath);
        return [0, -1.6 * L];
      } },
      // head: slow loll, drops back a little on each sigh
      { name: 'head', at: [350, 742], radius: 58, move: (c, m) => {
        const a = lazy(m), s = sigh(c.breath), w = TAU * c.drift / 9.5;
        return [a * (3.2 * Math.sin(w) - 3 * s), a * (1.6 * Math.sin(w + 1.2) + 1.5 * s)];
      } },
      // raised knee flops side to side; thigh and shin follow partway
      { name: 'knee', at: [765, 430], radius: 72, move: (c, m) => {
        const k = kneeSway(c.drift) * lazy(m);
        return [16 * k, 2.5 * Math.abs(k)];
      } },
      { name: 'thigh', at: [705, 520], radius: 55, move: (c, m) => [8 * kneeSway(c.drift) * lazy(m), 0] },
      { name: 'shin', at: [835, 560], radius: 50, move: (c, m) => [7 * kneeSway(c.drift) * lazy(m), 0] },
      // outstretched foot: idle little flexes in bursts
      { name: 'foot', at: [1030, 612], radius: 36, move: (c, m) => {
        const w = taps(c.fidget, 5.5, 1, 3, 0.55) * fidgety(m);
        return [2.5 * w, -6 * w];
      } },
      // hand resting on belly: fingers drum now and then
      { name: 'fingers', at: [548, 598], radius: 26, move: (c, m) => {
        const w = taps(c.fidget, 8, 3.5, 4, 0.3) * fidgety(m);
        return [0.5 * w, -2.8 * w];
      } },
    ],
  }],
};
