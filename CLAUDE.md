# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

The aim is to turn the user's hand-drawn figure drawings into animated **characters** who share one side-scrolling scene and, eventually, interact. The user keeps adding drawings; each becomes one or more characters.

The end goal matters more than any current file. `lying-around.html` (the first prototype, made in the Claude app) only set the vibe: subtle, characterful idle motion, with lines that bend smoothly instead of breaking. Pick whatever structure best serves the multi-character scene.

## Running

No build step and no dependencies: plain ES modules served as static files.

```
python3 tools/serve.py   # then open http://localhost:8000; restart it after editing serve.py
```

- **Use `tools/serve.py`, not `python3 -m http.server`.** It sends `Cache-Control: no-store`; otherwise browsers cache the modules and edits silently don't show up. It also accepts `POST /positions`, which writes `positions.json` (drag-to-move saves), and listens on 127.0.0.1 only. Modules and images don't load from `file://`.
- Debug: `?still` shows everything at rest (a good cutout is then indistinguishable from the drawing), `?pins` starts with pins and cutout outlines shown, and `window.scene` is exposed in the console.
- There is no lint or test setup.
- **Drawings are gitignored** (all images are): `figureDrawings/` exists only locally, so a fresh clone has no art.
- **Verifying without a browser:** in past sessions Claude wasn't allowed to start a server or headless Chrome. Instead it checked engine logic in Node, faking canvases with `{ width, height, getContext: () => ({ getImageData, putImageData }) }`, and checked cutouts, pins and layouts with Python previews (opencv/numpy in a scratch venv). Say so when something hasn't been seen running.

## How the user works

- They tune placements by hand in `src/main.js`, or by dragging characters (saved in `positions.json`). Don't overwrite their numbers; convert them if the placement system changes.
- They commit by asking ("commit the current changes"). Commit only when asked.
- They give feedback by eye ("too sudden", "a bit bigger"). Make the change, explain what moved, and name the knob that tunes it.
- Mood inputs: they like simple per-character sliders (Boredom, Restlessness) that change how a character moves. Keep them simple, not an emotion system.

## Architecture (`src/`)

**World and camera** (`engine/scene.js`)
- World units are plantMum's drawing pixels. The view always shows y `world.y..world.y + world.h` (0..1460, the height of her room) and scrolls sideways across the bounds of everything added, plus a margin. The camera clamps only its target and eases toward it.
- Floor perspective `{ horizon: -700, middle: 1000 }`: something standing at y = 1000 is drawn at its `baseScale` and shrinks linearly toward the horizon.
- Draw order (`depth`) is the world y of a character's ground point, so nearer characters draw in front. The opaque room backdrop is always at the back, and a transparent prop sits just behind its furthest-back character. `depth: n` on a placement overrides this, but only while she's at that placed spot.
- Off-screen entities keep their clocks running but skip deforming and drawing.

**Loading drawings** (`scene.loadDrawing(def, opts)`)
- Each character is cut out into its own entity, and the rest becomes a backdrop unless `backdrop: false`.
- Placement is either `at: [x, y]`, where `def.anchor` (the ground point) lands, with perspective scale and an optional `scale` override of `baseScale`; or legacy `x, y, scale` (top-left, no perspective). `rotate` is in degrees.
- Loading a drawing twice gives independent copies: ids get `#2`, and clocks start at random phases.
- Recolouring (`engine/cutout.js`): `ink` and `fill` (one colour or a list) name the drawing's flat colours, and paper is sampled from the corner. Every pixel is read as a blend of its two nearest palette colours. `adapt: { paper, ink }` swaps them for the scene's: characters get the scene's cream paper, and an adapted backdrop's paper turns transparent.
- `paperInside: 'keep'` (used by Delphine) restores the drawing's own paper colour where it's enclosed by her lines, but not in **gaps between limbs**. A gap is walled in mostly by outline ink and has no background within reach. See `keepEnclosedPaper`.
- `wall: true` on a drawing hangs it on the wall: `at` places its anchor with no perspective (also when dragged), it draws behind everyone on the floor (depth y − 1e6), and it has no backdrop.
- `fillHoles` paints each character's cutout region with paper on the backdrop, so a moving character never reveals a static copy of herself.

**Characters** (`engine/entity.js`)
- An entity has one or more **poses**. Each pose is a texture on a warp mesh (`engine/warp.js`, about 12 px cells, Gaussian pin falloff) with its own pins and an `anchor`, the pivot that stays put through pose changes. `x, y` is where the active pose's anchor sits.
- Each pin is `{ name, at, radius, move(clock, mood) -> [dx, dy] }`, plus an optional `core`: a radius that moves rigidly (a pupil sliding as one piece), with the falloff starting at its edge. Keep the falloff `radius` above the largest offset, or the mesh folds. A character's `cell` (working px, default 12) sets the mesh fineness. Named `clocks` advance at mood-dependent tempos. `moods` are 0..1 and ease toward their slider targets.
- Multi-pose characters hold a pose for `hold(mood)` seconds (or that pose's own `hold`), then change pose using a `transition`:
  - `'turn'`: a paper-cutout spin around the anchor, crossfading at the thinnest point.
  - `'flicker'`: soft opacity pulses (the `FLICKER` keyframes) with a small stepped jitter.
- `limbs` names body points shared across poses. During a turn they reach toward their spot in the other pose: `turnReach` of the way, capped at `turnMax` source px. With `turnLead`, the reach starts that many seconds before the flip.
- A pose (or single-pose character) with `paper: 'clear'` shows only its strokes.
- Timing helpers include `burst` (an envelope every so often) and `glances` (holds with quick darts).
- `flicker(clock, mood) -> [alpha, dx]` dims and nudges the whole entity each frame (currently unused; off while paused).
- `layers()` returns what to draw each frame. `toLocal` and `contains` do hit-testing against the pose outline, ignoring the warp. `think(self, scene, dt)` is an unused hook meant for interaction.
- `engine/renderer.js` is WebGL1 with premultiplied alpha. Each draw takes the pose anchor, a horizontal squash and an alpha. `engine/motion.js` has the timing helpers (`breath`, `sigh`, `taps`, `keyframes`).

**Drawing files** (`src/drawings/<name>.js`; symbol images live in `symbols/`, also gitignored)
- One data file per drawing: `src`, `resolution`, `baseScale`, `anchor`, colours, `adapt`, optional backdrop pins, and `characters`. Each character has a human `name`, a working `title`, `thoughts` (short lines for her thought bubbles), moods, clocks, and either a `cutout` and `pins` or `poses`.
- **All coordinates, radii and motion amplitudes are in source-drawing pixels.** The engine converts them.

**UI** (`src/ui/`)
- `panel.js`: scene controls along the bottom (Pause, Show pins, Speed).
- `popup.js`: a character's **hover card** (or tap). It shows her name, title and pose, mood sliders, Turn or Flicker, Reset position, and live placement info. It closes 300 ms after the pointer leaves both her and the card.
- `move.js` and `positions.js`: **drag a character to move her.**
  - A press is caught in the capture phase, so it doesn't scroll the scene.
  - She rescales around the grabbed point, which stays under the cursor.
  - The scroll limits freeze during the drag.
  - On release, moved characters' ground points are saved to `positions.json` (`{ entityId: [x, y] }`), or to localStorage without serve.py. **`positions.json` overrides main.js placements**, so if an `at` edit doesn't take effect, check there or use Reset position.
- `thoughts.js`: **thought bubbles.** Now and then an on-screen character (at most 2 at once) thinks one of the `thoughts` in her drawing file: a cloud pops up near her `head` pin, follows it, and fades. A bubble never covers a figure's outline or another bubble, though it may cover wall symbols: it takes the first clear spot around her head, moves if anyone gets in the way, and is dropped if nowhere is clear. Bored characters think more often; none while paused. Timings are constants at the top. Drawn on the overlay canvas via `scene.onOverlay`; the panel's Hide thoughts turns them off.
- `scroll.js`: wheel and trackpad, dragging the floor, arrow or A/D keys, and the edge hints. `dom.js` has small helpers.

## Current cast (`src/main.js`)

Placements are the user's; dragged positions in `positions.json` (if any) override them.

| Name (title) | Drawing | Notes |
|---|---|---|
| Iris (Plant mum) | `plantMum` | Lies on the rug in her room, the only backdrop. Moving her leaves a cream patch in the rug. |
| Clara (Stretching / Thinking) | `lifeDraw02` | Two poses, `turn`, with limb reach. Left of the room. |
| Rosa (Stepping) | `composition01` | Figure plus a `paper: 'clear'` script pose with `flicker`; the script shows for under a second. Hand-set `depth: 0.7` keeps her behind Iris's head. |
| Anahera (Twisting), Nadia (Reaching) | `composition03` | Red-filled dancers. Their black koru are a transparent backdrop with a travelling wave. |
| Juno (Legs up) | `lifeDraw05` | Top-down lying figure, right of the room. |
| Delphine (Leopardskin) | `leopardskin` (file spelled `leaopardskin copy.png`) | Three poses (reclining, perching, kneeling), `turn`, with pose anchors at her **hips**, `turnLead: 1.2`, and `paperInside: 'keep'` (pink halftone kept, limb gaps cleared). `baseScale: 0.464` gives 0.41 at mid-frame. Her perching feet leave the frame below about `at` y 1030. |
| Odile (Behind / Holding on) | `lifeDraw04` | One woman drawn twice: from behind (arm out, legs crossed) and, from the waist up, hugging herself. Two poses, `turn`, both anchored at her **head** (so hugging, her half-body hangs where her shoulders were), head and hand as limbs, `turnLead: 1`. The poses touch in the drawing, so the cutouts were split by hand. Magenta line with an orange `fill` glow; her Greek-key frames and friezes are a transparent backdrop to her left. Past Delphine, standing further back, with Theo near the front. |
| Theo (Standing / Sitting) | `lifeDraw03` | One man drawn twice: standing, and sitting on the floor (in the drawing his arm rests on his own standing leg). Two poses, `turn`, pose anchors at his ground point (feet / seat), head and hand as limbs, `turnLead: 1`. The poses touch in the drawing, so the cutouts were split by hand along the paper between the standing leg and the sitting shin. |
| Wall emblems: Glyph, Grille, Spur, Lattice, Obelisk, Knife, Crab, Bull, Dill, Balaclava, Fish, Ghost crab, Helm, Eye rose, Palms, Lily, filling every empty space | every image in `symbols/`, defined in `drawings/symbols.js` | Built by `drawings/emblem.js`: ink only, `wall: true`, still unless animated. Each load, every symbol's ink is a random colour from the figures' drawings (`palette()` in `main.js`: their `ink` and `fill`, minus black and colours too pale for ink), via `loadDrawing`'s `ink` option. Crab and Ghost crab have `skitter` (leg bursts, raised claws, Skittishness slider); Balaclava, Helm, Eye rose and Ghost crab's eyestalks have `suspicious` (glances and squints, Suspicion slider); Eye rose has `hop` (hops from the drawn stance onto its other leaf foot and back, Bounciness slider) and `suspicious` on its eye; Fish has `swim` (body wave to a swishing tail plus a side-to-side glide and a periodic tail `swish`, Liveliness slider); Bull has `breathe` (in-breath, then a snort billowing its cloud out, Temper slider); Palms have `wind` (lean and sway in gusts, fronds fluttering, Wind slider). **They aren't placed by hand:** after the figures load (and `positions.json` moves them), `engine/fill.js` marks the figures and the backdrops' ink (not paper, so symbols also hang in the empty parts of Iris's room; `INK` sets how unlike the paper a pixel must be), divides the wall into a grid of spots (`ROWS` high, `COLUMN` world units apart), and gives each spot a symbol at its normal size (`baseScale`, shrunk to fit in a row if taller), picked with equal chance from those that fit there, clear of everything by `GAP`. Spots with a figure in the way stay empty. A new arrangement every load; filled copies are marked `filler`, and dragging one isn't saved. Thought bubbles may cover them. New symbol: `tools/trace_symbol.py <image> --height N --name X` prints an entry to paste. |

## Adding a drawing

1. Look at it: palette, how many figures, what touches them.
2. Trace cutouts with `tools/trace_cutout.py` (needs opencv-python-headless and numpy; use a venv). It prints one polygon per figure, left to right, plus the paper and ink colours.
   - Default ink mode is for figures standing alone on paper, or with mostly closed outlines, like halftone.
   - `--figure-color R,G,B` finds solidly filled figures tangled up with other ink.
   - Hand-trace when the figure touches other objects (plantMum): hug tightly where she touches them.
3. Check outlines and pin positions on Python previews. Place pins on joints, with amplitudes in source px. Mirror existing drawing files for moods, clocks and motion style.
4. Add it to `main.js` with `at`. Check with `?still` and Show pins. Strong motion near a cutout edge kinks the backdrop's lines at the seam.

## Still open

- **Interaction:** characters don't react to each other yet (the `think` hook is unused). Moods only change through sliders.
- **Large moves:** a mesh warp only bends a drawing a little. Bigger changes go through extra poses (turn or flicker), not motion.
- **Backdrop gaps:** moving a character far from where she was drawn exposes the paper-filled hole in her original backdrop (relevant for Iris).
- **Loading cost:** recolouring big drawings in JS on every load takes time; caching the processed textures would help as the cast grows.
- `lying-around.html` (superseded prototype, local only and gitignored because it embeds a drawing; one line of about 280 KB, don't Read it whole) and `getting-up.gif` (reference animation) are earlier artefacts.
