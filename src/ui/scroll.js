// Side-scrolling controls: mouse wheel / trackpad, dragging the stage, and arrow or A/D keys
// (held keys glide). Also shows the edge hints while there's more strip to either side.

const KEY_SPEED = 900; // world units per second while a key is held

export function setupScrolling(stage, scene, { left, right } = {}) {
  const pxToWorld = px => px * (scene.world.h / stage.clientHeight);

  stage.addEventListener('wheel', e => {
    e.preventDefault();
    // trackpads send deltaX for sideways swipes; plain mouse wheels only send deltaY
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? stage.clientWidth : 1;
    scene.scrollBy(pxToWorld(d * unit));
  }, { passive: false });

  let drag = null;
  stage.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, id: e.pointerId };
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  });
  stage.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    scene.scrollBy(pxToWorld(drag.x - e.clientX), true);
    drag.x = e.clientX;
  });
  const endDrag = () => { drag = null; stage.classList.remove('dragging'); };
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);

  const held = new Set();
  const dirOf = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1 };
  addEventListener('keydown', e => {
    if (!(e.code in dirOf) || e.target.closest?.('input, textarea')) return;
    e.preventDefault();
    held.add(e.code);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  scene.onFrame(dt => {
    let dir = 0;
    for (const code of held) dir += dirOf[code];
    if (dir) scene.scrollBy(Math.sign(dir) * KEY_SPEED * dt);
    const room = scene.scrollRoom;
    if (left) left.hidden = !(room.left > 5);
    if (right) right.hidden = !(room.right > 5);
  });
}
