// Scene-wide controls along the bottom: playback and debug. Each character's own controls
// live in the hover card (ui/popup.js).
import { el, slider, toggle } from './dom.js';

export function buildPanel(root, scene) {
  root.append(el('fieldset', {}, [
    el('legend', { textContent: 'Scene' }),
    toggle('Pause', (on, b) => { scene.paused = on; b.textContent = on ? 'Play' : 'Pause'; }),
    toggle('Show pins', on => { scene.showPins = on; }),
    toggle('Hide thoughts', on => { scene.showThoughts = !on; }),
    slider('Speed', 1, 0.25, 2, 0.05, v => { scene.speed = v; }),
    el('span', { className: 'hint-text', textContent: 'Hover a character for her controls · drag her to move her' }),
  ]));
}
