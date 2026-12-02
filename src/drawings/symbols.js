import { emblem } from './emblem.js';

// Every symbol from the symbols/ folder, as a wall emblem (see emblem.js). Where each one hangs
// is in main.js. All coordinates are source px. To add a symbol, run
//   python tools/trace_symbol.py "symbols/<name> copy.png" --height 350 --name <Name>
// paste its entry below, and hang it in main.js.
//
// Per entry: baseScale sets its size (no perspective); resolution works on a smaller copy of a
// big photo; `skitter` and `suspicious` animate legs and eyes (see emblem.js).

export default [
  // A tall glyph: pale looping scribbles over dark script strokes that drip downward.
  emblem({
    id: 'glyph01a', src: 'symbols/glyph01a copy.jpg', name: 'Glyph', // 2105 × 3373
    resolution: 0.3, baseScale: 0.155, anchor: [1039, 1686],
    cutout: [[1537, 57], [1671, 79], [1987, 382], [2006, 483], [1704, 3217], [1466, 3314], [1398, 3314], [984, 2803],
      [678, 2309], [236, 1312], [72, 608], [746, 166], [972, 85]],
  }),
  // A spiked rosette: a ragged black blot around a curl, four thin spikes.
  emblem({
    id: 'rosette02', src: 'symbols/rosette02 copy.png', name: 'Spur', // 908 × 1029
    baseScale: 0.4, anchor: [448, 517],
    cutout: [[848, 625], [328, 976], [305, 977], [48, 487], [48, 465], [409, 57], [432, 57], [742, 438], [846, 598]],
  }),
  // A black blot with a diagonal lattice, inside a wavy spiked outline.
  emblem({
    id: 'rosette03', src: 'symbols/rosette03 copy.png', name: 'Lattice', // 485 × 577
    baseScale: 0.45, anchor: [233, 284],
    cutout: [[443, 12], [444, 487], [21, 555], [63, 78]],
  }),
  // A black blot with a square grille, inside a wavy spiked outline.
  emblem({
    id: 'rosette04', src: 'symbols/rosette04 copy.png', name: 'Grille', // 527 × 483
    baseScale: 0.5, anchor: [260, 240],
    cutout: [[505, 328], [418, 380], [143, 457], [129, 457], [90, 383], [49, 256], [14, 132], [14, 115], [122, 80],
      [375, 22], [505, 313]],
  }),
  emblem({
    id: 'balaclava', src: 'symbols/balaclava copy.jpg', name: 'Balaclava', // 1852 × 2387
    resolution: 0.4, cell: 8, baseScale: 0.162, anchor: [926, 1187],
    // pupils slide within the eye holes; lids narrow when looking sideways
    suspicious: {
      look: [38, 12], squint: 25,
      eyes: [
        { at: [715, 1000], core: 72, radius: 45, lids: [[700, 925], [700, 1080]], lidRadius: 45 },
        { at: [1325, 1005], core: 62, radius: 45, lids: [[1320, 940], [1320, 1070]], lidRadius: 45 },
      ],
    },
    cutout: [[1529, 2268], [1085, 2360], [901, 2342], [409, 2218], [189, 2109], [43, 1989], [54, 1575], [121, 1094], [206, 813], [299, 609], [497, 305], [859, 14], [1165, 15], [1475, 58], [1603, 155], [1696, 309], [1753, 549], [1811, 2095], [1645, 2216]],
  }),
  emblem({
    id: 'bull01', src: 'symbols/bull01 copy.jpg', name: 'Bull', // 2393 × 2110
    resolution: 0.25, cell: 8, baseScale: 0.160, anchor: [1200, 1068],
    // snorts out the cloud below its muzzle: the puffs billow away from the nostrils
    breathe: {
      from: [1300, 1320],
      puffs: [
        { at: [1460, 1360], radius: 160, push: 15 },  // the stream leaving the nostrils
        { at: [1300, 1650], radius: 260, push: 40 },
        { at: [1420, 1900], radius: 240, push: 50 },
        { at: [1710, 1460], radius: 260, push: 40 },
        { at: [1810, 1790], radius: 260, push: 55 },
        { at: [2020, 1330], radius: 260, push: 55 },
        { at: [2200, 1420], radius: 220, push: 65 },
      ],
      head: { at: [1000, 700], radius: 520, toss: [-10, -18] },
    },
    cutout: [[2332, 1521], [1913, 1991], [1440, 2094], [1322, 2098], [1271, 2078], [311, 1153], [62, 460], [74, 241], [139, 118], [235, 37], [1435, 39], [1613, 151], [1709, 241], [2317, 1310], [2344, 1424]],
  }),
  emblem({
    id: 'crab01', src: 'symbols/crab01 copy.jpg', name: 'Crab', // 2143 × 3445
    resolution: 0.2, cell: 8, baseScale: 0.136, anchor: [1080, 1718],
    // eight jointed legs (left outer to inner, then right inner to outer); claws held up
    skitter: {
      swing: 80, lift: 50, radius: 110,
      legs: [
        { hip: [780, 1400], knee: [230, 1720], tip: [262, 2697] },
        { hip: [760, 1660], knee: [456, 2094], tip: [714, 3054] },
        { hip: [870, 1820], knee: [727, 2389], tip: [924, 3251] },
        { hip: [1000, 1900], knee: [973, 2463], tip: [1158, 3325] },
        { hip: [1250, 1950], knee: [1367, 2463], tip: [1342, 3202] },
        { hip: [1400, 1880], knee: [1638, 2315], tip: [1515, 3153] },
        { hip: [1450, 1650], knee: [1773, 1970], tip: [1835, 2833] },
        { hip: [1430, 1400], knee: [1995, 1700], tip: [2032, 2438] },
      ],
      claws: [
        { at: [820, 450], radius: 200, move: [-25, -60] },
        { at: [1380, 500], radius: 200, move: [25, -60] },
      ],
    },
    cutout: [[1206, 3375], [874, 3311], [231, 2765], [116, 2610], [55, 2369], [165, 1686], [684, 217], [792, 78], [862, 60], [1436, 166], [2025, 1667], [2104, 2266], [2056, 2511], [1873, 2890], [1549, 3202]],
  }),
  emblem({
    id: 'crab02', src: 'symbols/crab02 copy.jpg', name: 'Ghost crab', // 2406 × 2707
    resolution: 0.2, cell: 8, baseScale: 0.145, anchor: [1203, 1367],
    // six dripping legs; the pincers at the top snap toward each other
    skitter: {
      swing: 70, lift: 40, radius: 100, every: 8.5,
      legs: [
        { hip: [650, 1300], tip: [397, 2128] },
        { hip: [720, 1450], tip: [600, 2398] },
        { hip: [800, 1600], tip: [793, 2630] },
        { hip: [1400, 1650], tip: [1364, 2485] },
        { hip: [1560, 1450], tip: [1644, 2311] },
        { hip: [1700, 1250], tip: [1866, 2195] },
      ],
      claws: [
        { at: [1083, 213], radius: 150, move: [40, 20] },
        { at: [1374, 250], radius: 150, move: [-40, 20] },
      ],
    },
    // and its eyestalks look about
    suspicious: {
      look: [45, 25],
      eyes: [{ at: [832, 667], radius: 90 }, { at: [1605, 687], radius: 90 }],
    },
    cutout: [[1450, 61], [1737, 245], [2358, 724], [2365, 795], [1951, 2181], [1908, 2242], [1399, 2525], [831, 2671], [743, 2673], [344, 2162], [40, 669], [224, 492], [607, 256], [1053, 94]],
  }),
  emblem({
    id: 'fish01', src: 'symbols/fish01 copy.jpg', name: 'Fish', // 1357 × 2413
    resolution: 0.25, cell: 8, baseScale: 0.168, anchor: [675, 1200],
    // head at the top, body down, tail curling up to the right: the tail fin swishes across
    // its own length while the whole fish glides side to side
    swim: {
      spine: [
        { at: [500, 300], radius: 220, amp: 0 }, // the head holds still
        { at: [440, 800], radius: 220, amp: 15 },
        { at: [390, 1300], radius: 260, amp: 45 },
        { at: [360, 1750], radius: 240, amp: 65 },
        { at: [560, 2230], radius: 190, amp: 80 },
        { at: [1050, 1880], radius: 300, amp: 120, across: [0.79, 0.61] },
      ],
      drift: { at: [675, 1200], core: 1500, amount: 200, period: 9, lean: 0 },
      // every few seconds the tail fin swings side to side about its base, a few times
      swish: {
        pivot: [640, 2260], angle: 16, every: 5, len: 1.4, hz: 2.2,
        pins: [{ at: [820, 2180], radius: 160 }, { at: [1000, 1950], radius: 200 }, { at: [1170, 1720], radius: 230 }],
      },
    },
    cutout: [[769, 2385], [682, 2386], [531, 2346], [307, 2174], [145, 1892], [59, 1561], [58, 993], [107, 690], [246, 201], [300, 93], [415, 19], [582, 14], [677, 74], [1297, 1828], [1279, 1940], [1161, 2119], [886, 2339]],
  }),
  emblem({
    id: 'flower01', src: 'symbols/flower01 copy.jpg', name: 'Eye rose', // 1715 × 3151
    resolution: 0.35, cell: 6, baseScale: 0.144, anchor: [833, 1577],
    // Drawn standing on his right foot (the leaf at the foot of the stem) with his left (the
    // lower right leaf) in the air. He hops onto the left: right foot up, left foot down, head
    // over it; then hops back.
    hop: {
      parts: [
        { name: 'right foot', at: [380, 2850], radius: 310, shift: [-60, -260], rise: 50 },
        { name: 'left foot', at: [1250, 2060], radius: 330, shift: [-70, 280], rise: 50 },
        { name: 'head', at: [820, 700], radius: 480, shift: [80, 30], rise: 90 },
        { name: 'stem', at: [760, 1850], radius: 320, shift: [50, 60], rise: 60 },
      ],
    },
    // and the eye looks side to side
    suspicious: {
      look: [90, 20], squint: 30,
      eyes: [{ at: [834, 721], core: 56, radius: 100, lids: [[834, 630], [834, 830]], lidRadius: 80 }],
    },
    cutout: [[99, 3142], [73, 3103], [15, 1577], [196, 388], [396, 201], [773, 24], [1005, 12], [1246, 220], [1504, 649], [1622, 1129], [1647, 2178], [435, 3079], [209, 3141]],
  }),
  emblem({
    id: 'flower02', src: 'symbols/flower02 copy.jpg', name: 'Lily', // 1986 × 2137
    resolution: 0.25, baseScale: 0.176, anchor: [988, 1072],
    cutout: [[1918, 696], [1944, 799], [1941, 908], [1436, 1851], [1247, 2053], [1059, 2092], [197, 1831], [39, 1650], [31, 1578], [101, 909], [146, 766], [253, 600], [690, 52], [743, 53], [1832, 596]],
  }),
  emblem({
    id: 'flower03', src: 'symbols/flower03 copy.jpg', name: 'Dill', // 1119 × 1698
    resolution: 0.35, baseScale: 0.229, anchor: [551, 836],
    cutout: [[831, 6], [958, 85], [1095, 243], [1096, 279], [673, 1661], [618, 1665], [127, 1173], [6, 1027], [6, 988], [61, 838], [226, 506], [415, 196], [584, 54], [683, 21]],
  }),
  emblem({
    id: 'helm', src: 'symbols/helm copy.png', name: 'Helm', // 471 × 656
    resolution: 1, cell: 6, baseScale: 0.502, anchor: [234, 335],
    // the eyes inside the slits slide; the slits narrow
    suspicious: {
      look: [10, 3], squint: 6,
      eyes: [
        { at: [175, 300], core: 13, radius: 12, lids: [[172, 282], [172, 318]], lidRadius: 12 },
        { at: [318, 298], core: 14, radius: 12, lids: [[318, 280], [318, 318]], lidRadius: 12 },
      ],
    },
    cutout: [[348, 51], [386, 96], [399, 130], [412, 199], [404, 553], [232, 633], [195, 632], [59, 593], [57, 331], [67, 281], [91, 230], [140, 155], [223, 59], [273, 36], [314, 38]],
  }),
  emblem({
    id: 'knife01', src: 'symbols/knife01 copy.jpg', name: 'Knife', // 564 × 1519
    resolution: 0.35, baseScale: 0.219, anchor: [289, 753],
    cutout: [[247, 0], [405, 82], [556, 600], [369, 1506], [317, 1497], [227, 1353], [22, 643], [202, 5]],
  }),
  emblem({
    id: 'obelisk01', src: 'symbols/obelisk01 copy.png', name: 'Obelisk', // 275 × 443
    resolution: 0.95, baseScale: 0.639, anchor: [136, 223],
    cutout: [[77, 426], [47, 401], [31, 365], [21, 306], [25, 230], [45, 146], [59, 120], [121, 29], [132, 22], [159, 20], [179, 34], [198, 84], [238, 219], [251, 282], [251, 303], [230, 341], [129, 415], [103, 426]],
  }),
  emblem({
    id: 'palms01', src: 'symbols/palms01 copy.jpg', name: 'Palms', // 1698 × 2236
    resolution: 0.3, cell: 8, baseScale: 0.192, anchor: [841, 1098],
    // two palms bending in a wind from the left: trunks give more higher up, fronds flutter
    wind: {
      lean: 60,
      parts: [
        { name: 'left trunk', at: [530, 1150], radius: 220, give: 0.3 },
        { name: 'left crown', at: [560, 520], radius: 230, give: 1 },
        { at: [170, 240], radius: 130, give: 1.2, flutter: 4 },
        { at: [40, 520], radius: 150, give: 1.2, flutter: 6 },
        { at: [510, 150], radius: 130, give: 1.3, flutter: 4 },
        { at: [730, 140], radius: 130, give: 1.3, flutter: 4 },
        { at: [830, 470], radius: 120, give: 1.2, flutter: 4 },
        { name: 'right trunk', at: [760, 1150], radius: 220, give: 0.3 },
        { name: 'right crown', at: [1100, 480], radius: 260, give: 1 },
        { at: [950, 100], radius: 130, give: 1.3, flutter: 4 },
        { at: [1210, 60], radius: 130, give: 1.3, flutter: 4 },
        { at: [1430, 80], radius: 150, give: 1.3, flutter: 4 },
        { at: [1630, 310], radius: 160, give: 1.2, flutter: 6 },
        { at: [1460, 850], radius: 150, give: 1.2, flutter: 6 },
      ],
    },
    cutout: [[1492, 24], [1677, 289], [1516, 906], [631, 2182], [547, 2193], [394, 2124], [360, 2049], [5, 549], [5, 502], [148, 207], [486, 99], [1195, 3]],
  }),
];
