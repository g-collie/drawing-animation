// Controls: a group of mood sliders per character (only for characters on screen), plus
// scene-wide playback and debug.

function el(tag, props = {}, children = []) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

function slider(label, value, min, max, step, onInput) {
  const input = el('input', { type: 'range', min, max, step, value });
  input.addEventListener('input', () => onInput(+input.value));
  return el('label', {}, [el('span', { textContent: label }), input]);
}

function toggle(label, onToggle) {
  const b = el('button', { textContent: label, type: 'button' });
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    onToggle(on, b);
  });
  return b;
}

export function buildPanel(root, scene) {
  const moods = el('div', { className: 'moods' });
  const groups = new Map();
  const addCharacter = e => {
    if (!e.isCharacter) return;
    const group = el('fieldset', {}, [el('legend', { textContent: e.name })]);
    for (const [key, def] of Object.entries(e.moods)) {
      group.append(slider(def.label, def.value, 0, 1, 0.01, v => e.setMood(key, v)));
    }
    if (e.poses.length > 1) {
      const turn = el('button', { type: 'button', textContent: e.transition === 'flicker' ? 'Flicker' : 'Turn' });
      turn.addEventListener('click', () => e.requestTurn());
      group.append(turn);
    }
    moods.append(group);
    groups.set(e, group);
  };
  scene.characters.forEach(addCharacter);
  scene.onAdd(addCharacter);

  const playback = el('fieldset', {}, [
    el('legend', { textContent: 'Scene' }),
    toggle('Pause', (on, b) => { scene.paused = on; b.textContent = on ? 'Play' : 'Pause'; }),
    toggle('Show pins', on => { scene.showPins = on; }),
    slider('Speed', 1, 0.25, 2, 0.05, v => { scene.speed = v; }),
  ]);

  root.append(moods, playback);

  // Only show sliders for characters you can see; checked a few times a second.
  let since = 0;
  scene.onFrame(dt => {
    if ((since += dt) < 0.25) return;
    since = 0;
    for (const [e, group] of groups) group.hidden = !scene.isVisible(e, 0);
  });
}
