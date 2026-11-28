// Drag a character to move her. Pressing on a character and dragging moves her (dragging
// empty floor still scrolls the scene); a press without a drag opens her card instead. Her
// size and draw order follow where she ends up, and the new spot is saved on release. She
// grows and shrinks around the point you grabbed, so that point stays under the cursor.
import { savePositions } from './positions.js';

const DRAG_START = 4; // css px before a press becomes a drag

export function setupMoving(stage, scene, popup) {
  let drag = null;
  const local = ev => { const r = stage.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  const toWorld = ([x, y]) => {
    const dpr = window.devicePixelRatio || 1, cam = scene.cam;
    return [(x * dpr - cam.x) / cam.scale, (y * dpr - cam.y) / cam.scale];
  };

  // capture phase, so a press on a character never reaches the scene's drag-to-scroll
  stage.addEventListener('pointerdown', ev => {
    if ((ev.pointerType === 'mouse' && ev.button !== 0) || ev.target.closest('.popup')) return;
    const at = local(ev);
    const e = scene.characterAt(...at);
    if (!e || !e.home) return;
    ev.stopPropagation();
    stage.setPointerCapture(ev.pointerId);
    const pose = e.poses[e.pose];
    drag = { e, id: ev.pointerId, start: at, grab: e.toLocal(...toWorld(at), pose), pose, moving: false };
  }, { capture: true });

  stage.addEventListener('pointermove', ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    ev.stopPropagation();
    const [x, y] = local(ev);
    if (!drag.moving) {
      if (Math.hypot(x - drag.start[0], y - drag.start[1]) < DRAG_START) return;
      drag.moving = true;
      scene.dragging = drag.e;
      stage.classList.add('moving');
      popup.hide();
    }
    // Move her ground point until the grabbed point sits under the cursor. Her scale depends on
    // where she stands, so settle it in a few small steps.
    const [cx, cy] = toWorld([x, y]);
    for (let i = 0; i < 4; i++) {
      const [gx, gy] = drag.e.toWorld(...drag.grab, drag.pose);
      scene.moveCharacter(drag.e, drag.e.ground[0] + cx - gx, drag.e.ground[1] + cy - gy);
    }
  }, { capture: true });

  const end = ev => {
    if (!drag || ev.pointerId !== drag.id) return;
    ev.stopPropagation();
    if (drag.moving) {
      scene.dragging = null;
      scene.updateContent(); // now the scroll limits catch up (the camera eases to them)
      savePositions(scene);
    }
    else popup.open(drag.e, local(ev)); // a click or tap: show her card
    scene.dragging = null;
    stage.classList.remove('moving');
    drag = null;
  };
  stage.addEventListener('pointerup', end, { capture: true });
  stage.addEventListener('pointercancel', end, { capture: true });
}
