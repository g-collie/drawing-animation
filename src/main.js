import { Scene } from './engine/scene.js';
import { buildPanel } from './ui/panel.js';
import plantMum from './drawings/plantMum.js';
import lifeDraw05 from './drawings/lifeDraw05.js';

const scene = new Scene(document.getElementById('stage'), document.getElementById('overlay'), {
  world: { w: 1254, h: 1460 },
});
buildPanel(document.getElementById('controls'), scene);

// ?still shows every entity at rest: a good cut-out is then indistinguishable from the drawing.
const params = new URLSearchParams(location.search);
if (params.has('still')) scene.paused = true;
if (params.has('pins')) scene.showPins = true;

try {
  // World units are Plant mum's drawing pixels; her room is the backdrop.
  await scene.loadDrawing(plantMum);
  // Legs up joins without her own backdrop. Turned 62° so she lies along the rug's diagonal
  // just below Plant mum, heads at the same end. Depth 0.5 puts her in front (she's nearer).
  await scene.loadDrawing(lifeDraw05, { x: 800, y: 470, scale: 0.27, rotate: 0, depth: 0.5, backdrop: false });
  scene.start();
} catch (err) {
  document.getElementById('error').textContent = err.message;
  throw err;
}

window.scene = scene; // handy for poking at moods and pins from the console
