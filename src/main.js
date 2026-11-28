import { Scene } from './engine/scene.js';
import { buildPanel } from './ui/panel.js';
import { setupScrolling } from './ui/scroll.js';
import plantMum from './drawings/plantMum.js';
import lifeDraw05 from './drawings/lifeDraw05.js';
import lifeDraw02 from './drawings/lifeDraw02.js';
import composition03 from './drawings/composition03.js';

const scene = new Scene(document.getElementById('stage'), document.getElementById('overlay'), {
  // World units are Plant mum's drawing pixels. The view always shows y 0..1460 (her room's
  // height) and scrolls sideways across everything placed: put drawings further right to
  // extend the strip.
  world: { y: 0, h: 1460 },
});
buildPanel(document.getElementById('controls'), scene);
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
  // The others join without their own backdrops.
  // Stretching / Thinking: one model, two poses. She stands where the stretching pose was drawn
  // and turns around into the thinking pose now and then.
  await scene.loadDrawing(lifeDraw02, { x: -400, y: 0, scale: 0.3, depth: 0.5, backdrop: false });
  // Twisting and Reaching dance at the far right, with their scrolls (a transparent backdrop).
  await scene.loadDrawing(composition03, { x: 800, y: -100, scale: 0.25, depth: 0.5 });
  // Legs up lies to the right of the room, in front of Plant mum (depth 0.5).
  await scene.loadDrawing(lifeDraw05, { x: 800, y: 470, scale: 0.27, rotate: 0, depth: 0.5, backdrop: false });

  // Further along the strip: copies placed by ground point with floor perspective, so their
  // size follows from how far back they stand (y: smaller = further back). Each copy moves
  // independently. Scroll right to find them.
  await scene.loadDrawing(lifeDraw02, { at: [2600, 1150], backdrop: false });   // near: larger
  await scene.loadDrawing(lifeDraw05, { at: [3300, 1000], backdrop: false });
  await scene.loadDrawing(composition03, { at: [4200, 850] });                  // further back
  await scene.loadDrawing(lifeDraw02, { at: [5300, 1000], backdrop: false });   // middle line
  await scene.loadDrawing(lifeDraw05, { at: [6000, 1100], rotate: 90, backdrop: false });

  scene.start();
} catch (err) {
  document.getElementById('error').textContent = err.message;
  throw err;
}

window.scene = scene; // handy for poking at moods and pins from the console
