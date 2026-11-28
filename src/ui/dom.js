// Tiny DOM helpers shared by the controls.

export function el(tag, props = {}, children = []) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...children);
  return e;
}

export function slider(label, value, min, max, step, onInput) {
  const input = el('input', { type: 'range', min, max, step, value });
  input.addEventListener('input', () => onInput(+input.value));
  return el('label', {}, [el('span', { textContent: label }), input]);
}

export function toggle(label, onToggle) {
  const b = el('button', { textContent: label, type: 'button' });
  b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    onToggle(on, b);
  });
  return b;
}
