// Hover card for a character: point at her on the stage (or tap her) and a card opens by the
// cursor with her name, mood sliders, a Turn button if she has poses, and where she's placed.
// It stays open while the pointer is over her or the card, and closes shortly after it leaves.
import { el, slider } from './dom.js';

const HIDE_DELAY = 300; // ms after leaving both the character and the card

const fmt = (v, d = 0) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });

export function setupPopups(stage, scene) {
  const card = el('div', { className: 'popup', hidden: true });
  card.setAttribute('role', 'dialog');
  stage.append(card);

  let current = null, hideTimer = null, overCard = false, live = null;

  const local = e => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };

  function show(entity, [x, y]) {
    clearTimeout(hideTimer);
    if (current !== entity) {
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

  function scheduleHide() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!overCard) { card.hidden = true; current = null; } }, HIDE_DELAY);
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
    if (e.poses.length > 1) {
      const b = el('button', { type: 'button', textContent: e.transition === 'flicker' ? 'Flicker' : 'Turn' });
      b.addEventListener('click', () => e.requestTurn());
      controls.append(b);
    }
    card.append(controls);

    const info = el('dl', { className: 'popup-info' });
    const row = (label) => { const dd = el('dd'); info.append(el('dt', { textContent: label }), dd); return dd; };
    const p = e.placement ?? {};
    const rows = {
      stands: row('Stands at'),
      placed: row(p.at ? 'Placed at' : 'Top-left'),
      scale: row('Scale'),
      depth: row('Depth'),
    };
    card.append(info);

    live = () => {
      const pose = e.poses[e.turn ? e.turn.to : e.pose];
      sub.textContent = [e.title, e.poses.length > 1 ? `${pose.name}${e.turn ? ' (turning)' : ''}` : null].filter(Boolean).join(' · ');
      rows.stands.textContent = `x ${fmt(e.ground[0])}, y ${fmt(e.ground[1])}`;
      rows.placed.textContent = p.at ? `[${p.at.map(v => fmt(v)).join(', ')}]` : `[${fmt(p.x)}, ${fmt(p.y)}]`;
      rows.scale.textContent = p.at
        ? `${fmt(p.scale, 3)}  (base ${fmt(p.base, 2)} × perspective ${fmt(p.perspective, 2)})`
        : fmt(p.scale, 3);
      rows.depth.textContent = `${fmt(e.depth)}${p.manualDepth !== undefined ? ' (set by hand)' : ' (from where she stands)'}`;
    };
    live();
  }

  let down = null;
  stage.addEventListener('pointermove', ev => {
    if (card.contains(ev.target)) return;
    if (ev.buttons) return; // dragging the scene
    const hit = scene.characterAt(...local(ev));
    if (hit) show(hit, local(ev));
    else if (current && !overCard) scheduleHide();
  });
  stage.addEventListener('pointerleave', () => { if (!overCard) scheduleHide(); });
  // scrolling moves her out from under the card, so let it go
  stage.addEventListener('wheel', () => { if (!overCard && current) scheduleHide(); }, { passive: true });
  // touch: a tap (no drag) on a character opens her card
  stage.addEventListener('pointerdown', ev => { down = card.contains(ev.target) ? null : local(ev); });
  stage.addEventListener('pointerup', ev => {
    if (!down || ev.pointerType === 'mouse') return;
    const [x, y] = local(ev);
    if (Math.hypot(x - down[0], y - down[1]) < 6) {
      const hit = scene.characterAt(x, y);
      if (hit) { current = null; show(hit, [x, y]); } else scheduleHide();
    }
  });

  card.addEventListener('pointerenter', () => { overCard = true; clearTimeout(hideTimer); });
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
}
