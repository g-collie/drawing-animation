// Hover card for a character: point at her on the stage (or tap her) and a card opens by the
// cursor with her name, mood sliders, a Turn button if she has poses, and where she's placed.
// It stays open while the pointer is over her or the card, and closes shortly after it leaves.
// Returns { open(entity, [x, y]), hide() } for the drag-to-move code (ui/move.js).
import { el, slider } from './dom.js';
import { saveState, savePositions } from './positions.js';

const HIDE_DELAY = 300; // ms after leaving both the character and the card

const fmt = (v, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });

export function setupPopups(stage, scene) {
  const card = el('div', { className: 'popup', hidden: true });
  card.setAttribute('role', 'dialog');
  stage.append(card);

  let current = null, hideTimer = null, overCard = false, live = null;

  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  function show(entity, [x, y], force = false) {
    clearTimeout(hideTimer);
    hideTimer = null;
    if (force || current !== entity) {
      current = entity;
      build(entity);
      card.hidden = false;
      // beside the cursor, kept inside the stage
      const pad = 12, w = card.offsetWidth, h = card.offsetHeight;
      const sw = stage.clientWidth, sh = stage.clientHeight;
      const left = x + 18 + w > sw - pad ? x - 18 - w : x + 18;
      card.style.left = `${Math.max(pad, Math.min(sw - w - pad, left))}px`;
      card.style.top = `${Math.max(pad, Math.min(sh - h - pad, y - h / 2))}px`;
    }
  }

  function hide() { clearTimeout(hideTimer); hideTimer = null; card.hidden = true; current = null; }

  // Start the close countdown once; further moves over empty floor don't restart it.
  function scheduleHide() {
    if (hideTimer) return;
    hideTimer = setTimeout(() => { hideTimer = null; if (!overCard) hide(); }, HIDE_DELAY);
  }

  function build(e) {
    card.replaceChildren();
    card.setAttribute('aria-label', `${e.name} controls`);
    const sub = el('p', { className: 'popup-sub' });
    card.append(el('h3', { textContent: e.name }), sub);

    const controls = el('div', { className: 'popup-controls' });
    for (const [key, def] of Object.entries(e.moods)) {
      controls.append(slider(def.label, e.moodTarget[key], 0, 1, 0.01, v => e.setMood(key, v)));
    }
    const buttons = el('div', { className: 'popup-buttons' });
    if (e.poses.length > 1) {
      const b = el('button', { type: 'button', textContent: e.transition === 'flicker' ? 'Flicker' : 'Turn' });
      b.addEventListener('click', () => e.requestTurn());
      buttons.append(b);
    }
    const reset = el('button', { type: 'button', textContent: 'Reset position' });
    reset.addEventListener('click', () => { scene.resetCharacter(e); savePositions(scene); live(); });
    buttons.append(reset);
    controls.append(buttons);
    card.append(controls);

    const info = el('dl', { className: 'popup-info' });
    const row = (label) => { const dd = el('dd'); info.append(el('dt', { textContent: label }), dd); return dd; };
    const p = e.placement ?? {};
    const rows = {
      stands: row(e.wall ? 'Hangs at' : 'Stands at'),
      moved: row('Moved'),
      placed: row(p.at ? 'Placed at' : 'Top-left'),
      scale: row('Scale'),
      depth: row('Depth'),
    };
    card.append(info);

    live = () => {
      const pose = e.poses[e.turn ? e.turn.to : e.pose];
      sub.textContent = [e.title, e.poses.length > 1 ? `${pose.name}${e.turn ? ' (turning)' : ''}` : null].filter(Boolean).join(' · ');
      rows.stands.textContent = `x ${fmt(e.ground[0])}, y ${fmt(e.ground[1])}`;
      rows.moved.textContent = !e.moved ? `no (drag ${e.wall ? 'it' : 'her'} to move)`
        : saveState.where === 'browser' ? 'yes, saved in this browser only (run tools/serve.py to save to positions.json)'
        : 'yes, saved to positions.json';
      reset.disabled = !e.moved;
      const f = e.home ? e.scale / e.home.scale : 1; // perspective change since she was placed
      rows.placed.textContent = p.at ? `[${p.at.map(v => fmt(v)).join(', ')}]` : `[${fmt(p.x)}, ${fmt(p.y)}]`;
      rows.scale.textContent = p.at
        ? `${fmt(p.scale * f, 3)}  (base ${fmt(p.base, 2)} × perspective ${fmt(p.perspective * f, 2)})`
        : fmt(p.scale * f, 3);
      const byHand = p.manualDepth !== undefined && !e.moved;
      rows.depth.textContent = byHand ? `${fmt(e.depth, 1)} (set by hand in main.js)`
        : e.wall ? 'on the wall, behind everyone' : `${fmt(e.depth)} (from where she stands)`;
    };
    live();
  }

  stage.addEventListener('pointermove', ev => {
    if (card.contains(ev.target)) return;
    if (ev.buttons || scene.dragging) return; // dragging the scene or a character
    const hit = scene.characterAt(...local(ev));
    stage.classList.toggle('over-character', !!hit);
    if (hit) show(hit, local(ev));
    else if (current && !overCard) scheduleHide();
  });
  stage.addEventListener('pointerleave', () => { if (!overCard) scheduleHide(); });
  // scrolling moves her out from under the card, so let it go
  stage.addEventListener('wheel', () => { if (!overCard && current) scheduleHide(); }, { passive: true });
  // a press on empty floor closes the card (presses on characters are handled in ui/move.js)
  stage.addEventListener('pointerdown', ev => { if (!card.contains(ev.target) && current) scheduleHide(); });

  card.addEventListener('pointerenter', () => { overCard = true; clearTimeout(hideTimer); hideTimer = null; });
  card.addEventListener('pointerleave', () => { overCard = false; scheduleHide(); });
  // keep the scene's drag and wheel scrolling from firing through the card
  card.addEventListener('pointerdown', ev => ev.stopPropagation());
  card.addEventListener('wheel', ev => ev.stopPropagation());

  let since = 0;
  scene.onFrame(dt => {
    if (card.hidden || !live || (since += dt) < 0.2) return;
    since = 0;
    live();
  });

  return { open: (e, at) => show(e, at, true), hide };
}
