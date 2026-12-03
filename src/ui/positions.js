// Where characters have been dragged to. Saved to positions.json in the project (via the save
// endpoint in tools/serve.py) so moves survive reloads and can be committed. If that endpoint
// isn't there (e.g. plain `python3 -m http.server`), moves are kept in this browser instead.
//
// positions.json maps entity ids to ground points: { "leopardskin:model": [2850, 804], ... }.
// It overrides the placement in main.js for those characters; Reset in a character's card
// removes her entry.

const FILE = 'positions.json';
const LOCAL_KEY = 'drawing-animation:positions';

export const saveState = { where: null }; // 'file' | 'browser' | null, for the card to report

export async function loadPositions(scene) {
  let data = null;
  try {
    const r = await fetch(FILE, { cache: 'no-store' });
    if (r.ok) data = await r.json();
  } catch { /* no file yet */ }
  if (!data) {
    try { data = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); } catch { data = null; }
    if (data) saveState.where = 'browser';
  } else saveState.where = 'file';
  for (const e of scene.characters) {
    if (e.filler) continue; // symbols filling the wall are placed afresh on every load
    const p = data?.[e.id];
    if (Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)) scene.moveCharacter(e, p[0], p[1]);
  }
}

let pending = null;
/** Save every moved character's ground point (debounced a little). */
export function savePositions(scene) {
  clearTimeout(pending);
  pending = setTimeout(async () => {
    const data = {};
    for (const e of scene.characters) if (e.moved && !e.filler) data[e.id] = e.ground.map(v => Math.round(v));
    try {
      const r = await fetch('/positions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!r.ok) throw new Error(`save failed: ${r.status}`);
      saveState.where = 'file';
      localStorage.removeItem(LOCAL_KEY);
    } catch (err) {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
      saveState.where = 'browser';
      console.warn('Could not save positions.json (run tools/serve.py); kept in this browser instead.', err);
    }
  }, 150);
}
