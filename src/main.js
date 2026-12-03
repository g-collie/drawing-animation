import { Scene } from './engine/scene.js';
import { buildPanel } from './ui/panel.js';
import { setupScrolling } from './ui/scroll.js';
import { setupPopups } from './ui/popup.js';
import { setupMoving } from './ui/move.js';
import { setupThoughts } from './ui/thoughts.js';
import { loadPositions } from './ui/positions.js';
import plantMum from './drawings/plantMum.js';
import lifeDraw05 from './drawings/lifeDraw05.js';
import lifeDraw02 from './drawings/lifeDraw02.js';
import composition03 from './drawings/composition03.js';
import composition01 from './drawings/composition01.js';
import leopardskin from './drawings/leopardskin.js';
import lifeDraw03 from './drawings/lifeDraw03.js';
import lifeDraw04 from './drawings/lifeDraw04.js';
import symbols from './drawings/symbols.js';

const scene = new Scene(document.getElementById('stage'), document.getElementById('overlay'), {
  // World units are Plant mum's drawing pixels. The view always shows y 0..1460 (her room's
  // height) and scrolls sideways across everything placed: put drawings further right to
  // extend the strip.
  world: { y: 0, h: 1460 },
});
buildPanel(document.getElementById('controls'), scene);
const popup = setupPopups(document.getElementById('viewport'), scene);
setupMoving(document.getElementById('viewport'), scene, popup);
setupThoughts(scene); // characters' thought bubbles (lines in each drawing file's `thoughts`)
setupScrolling(document.getElementById('viewport'), scene, {
  left: document.getElementById('hint-left'),
  right: document.getElementById('hint-right'),
});

// ?still shows every entity at rest: a good cut-out is then indistinguishable from the drawing.
const params = new URLSearchParams(location.search);
if (params.has('still')) scene.paused = true;
if (params.has('pins')) scene.showPins = true;

try {
  // World units are Plant mum's drawing pixels; her room is the backdrop.
  await scene.loadDrawing(plantMum);
  // Everyone else is placed by ground point (`at`: where their feet, or a lying body's middle,
  // touch the floor). Size follows floor perspective and draw order follows that y, so nearer
  // characters are drawn in front. Add `depth: n` to a line to override the draw order (the
  // room is always at the back; characters' natural depths are their ground y, ~700-1300).
  //
  // Stretching / Thinking: one model, two poses. She turns around between them now and then.
  await scene.loadDrawing(lifeDraw02, { at: [-338, 1080], backdrop: false });
  // Twisting and Reaching dance at the far right, with their koru (a transparent backdrop).
  await scene.loadDrawing(composition03, { at: [1300, 790] });
  // Legs up lies to the right of the room, nearer than the dancers so drawn in front of them.
  await scene.loadDrawing(lifeDraw05, { at: [1283, 1026], backdrop: false });
  // Stepping, who flickers briefly into her script now and then. depth 0.7 overrides her
  // standing depth to keep her behind Plant mum (natural depth 760), whose head she overlaps,
  // while staying in front of the room.
  await scene.loadDrawing(composition01, { at: [-50, 1080], depth: 0.7, backdrop: false });
  // Leopardskin (Delphine): one model, three poses (reclining, perching, kneeling), turning
  // between them. To the right of the dancers' koru; scroll right to find her. Placed so all
  // three poses sit vertically centred in the frame (y 303..1157, hips at y ~733), where her
  // standard size (baseScale in her drawing file) comes out at 0.41.
  await scene.loadDrawing(leopardskin, { at: [2400, 1050], backdrop: false });
  // Past the symbol gallery: Odile (seen from behind, then turning to hug herself) with
  // her Greek-key frames and friezes behind her to the left (a transparent backdrop), then
  // Theo, who stands, then sits down on the floor, then gets up again (two poses).
  await scene.loadDrawing(lifeDraw04, { at: [6950, 1080] });
  await scene.loadDrawing(lifeDraw03, { at: [7600, 1100], backdrop: false });

  // Wall emblems (every symbol in drawings/symbols.js): ink-only, hung on the wall behind
  // everyone. Each `at` is where that symbol's middle hangs; its size
  // is baseScale in symbols.js (no perspective). Drag them like characters. A symbol left out
  // of this list isn't shown.
  const wall = {
    glyph01a: [-560, 620],   // far left, before Clara
    rosette04: [130, 230],   // between Clara and Iris's plants
    obelisk01: [800, 200],   // on Iris's wall, above her knee
    knife01: [2200, 1000],   // in the gap between Rosa and Delphine
    rosette02: [2450, 300],  // high up, left of Delphine
    rosette03: [3200, 165],  // above Delphine
    // a gallery wall past Delphine: two staggered rows
    crab01: [4050, 560],
    bull01: [4480, 300], flower03: [4480, 860],
    balaclava: [4900, 300], fish01: [4900, 860],
    crab02: [5320, 560],
    helm: [5720, 300], flower01: [5720, 860],
    palms01: [6120, 300], flower02: [6120, 860],
  };
  // Each symbol's ink is a colour from the figures' drawings, picked at random on every load.
  const inks = palette([lifeDraw02, lifeDraw03, lifeDraw04, lifeDraw05, composition01, composition03, leopardskin]);
  const pick = () => inks[Math.floor(Math.random() * inks.length)];
  for (const def of symbols) if (wall[def.id]) await scene.loadDrawing(def, { at: wall[def.id], ink: pick() });

  // Further along the strip: copies placed by ground point with floor perspective, so their
  // size follows from how far back they stand (y: smaller = further back). Each copy moves
  // independently. Scroll right to find them.
  //will add later thanks for building the functionality

  // Characters you've dragged elsewhere (saved in positions.json) override the spots above.
  await loadPositions(scene);
  
  scene.start();
} catch (err) {
  document.getElementById('error').textContent = err.message;
  throw err;
}

window.scene = scene; // handy for poking at moods and pins from the console

/**
 * The ink and fill colours the figures' drawings are made of, for the symbols to borrow. Leaves
 * out black (the symbols' own ink) and anything too pale to read as ink on the cream paper.
 */
function palette(defs) {
  const lum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const all = defs.flatMap(d => [d.ink, ...(!d.fill ? [] : Array.isArray(d.fill[0]) ? d.fill : [d.fill])]);
  const seen = new Set();
  return all.filter(c => c && Math.max(...c) > 40 && lum(c) < 200 && !seen.has(c.join()) && seen.add(c.join()));
}
