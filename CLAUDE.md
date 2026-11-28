# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

The aim is to turn the user's hand-drawn line figure drawings into animated "characters". Several characters, each from a different drawing, live in the same space on screen and interact with each other. The user will keep adding drawings over time.

**The end goal matters most. The current files are concept art.** `lying-around.html` was a quick prototype made in the Claude app to show the vibe: a drawing that comes alive with subtle, characterful idle motion while its lines bend smoothly instead of breaking. It does not set the format, the stack or the architecture. Choose whatever tech and structure best serves a shared multi-character scene, such as a different renderer, a build setup, or separate asset files instead of embedded data URIs. Don't preserve the single-file HTML shape for its own sake.

## Running

No build step and no dependencies: plain ES modules served as static files. Serve the folder over HTTP, because modules and image loading fail from `file://`. Use `tools/serve.py`: it sends `Cache-Control: no-store`. With plain `python3 -m http.server`, browsers cache the ES modules, and edits (like placement changes in `main.js`) silently don't show up.

```
python3 tools/serve.py   # then open http://localhost:8000
```

Debug URL params: `?still` shows everything at rest (a good cutout is then indistinguishable from the original drawing), and `?pins` starts with pins and cutout outlines shown. `window.scene` is exposed for poking at entities and moods from the console. There is no lint or test setup.

Drawings live in `figureDrawings/` and are **gitignored** (all images are), so a fresh clone has no art. The app needs the drawing files present locally.

## Architecture (`src/`)

- `engine/scene.js`: `Scene` is the shared world: a long horizontal strip viewed like a **side-scroller**. The camera always fits `world.y..world.y+world.h` to the canvas height and scrolls sideways across the bounds of everything added, plus `margin` at each end. It starts at the left end. Off-screen entities keep their clocks running but skip deforming and drawing. Floor **perspective** `{ horizon, middle }`: something standing at y = `middle` is drawn at its `baseScale`, and it shrinks linearly toward the horizon. `scene.loadDrawing(def, opts)` brings a drawing in. Each character is cut out into its own entity, and the rest becomes a backdrop unless `backdrop: false`. You place it either by `at: [x, y]`, the ground point where `def.anchor` lands, which gets perspective scale and depth = y, or by legacy `x, y, scale`, the top-left corner with an explicit scale. Loading a drawing twice gives independent copies; clocks start at random phases. **Draw order** comes from where things stand: a character's depth is the world y of its ground point. That's its `anchor` (or its first pose's), else the drawing's `anchor` if it has one character, else the bottom-centre of its cutout. Nearer characters draw in front. An opaque backdrop (the room) is always at the back. A transparent backdrop (a prop) sits just behind its furthest-back character. `depth: n` on a placement overrides this for that drawing: its characters get n and its backdrop n − 1.
- `engine/cutout.js`: splits a drawing into layers. `cutOut` clips a character along its polygon. `fillHoles` paints the same polygons with paper colour on the backdrop, eroded by 3px, so a moving character never reveals a static copy of itself. Paper colour is sampled from the drawing's corner.
- `engine/entity.js`: `Entity` is one or more **poses** (each a texture on a warp mesh with its own pins) with a world transform (`x`, `y`, `scale`, `rotation`, `depth`). `x, y` is where the active pose's `anchor` sits. A multi-pose character holds a pose for `hold(mood)` seconds, then turns. The turn narrows her horizontally around the anchor like a spinning paper cutout, crossfades the poses at the thinnest point, and widens again. If the character defines `limbs` (named body points in each pose), extra limb pins (shown as `name ↝` in Show pins) pull each limb part of the way toward its spot in the other pose during the turn. That's `turnReach` (0..1), capped at `turnMax` source px. The outgoing pose reaches toward the incoming one, and the incoming pose starts reaching back and settles. With `turnLead: s`, the reach starts s seconds before the flip: 60% happens in that lead-in, during the end of the hold, and the rest during the turn. The Turn button calls `requestTurn()`, which goes through the lead-in. `transition: 'flicker'` swaps poses instead with a soft glitch. The incoming pose fades in through a couple of opacity pulses (the `FLICKER` keyframes in entity.js), with a small stepped sideways jitter. Each pose can have its own `hold`, and a pose with `paper: 'clear'` is cut from a transparent-paper sheet. `layers()` says what to draw each frame. The panel adds a Turn button for her. Characters also have `moods` (0..1 sliders that ease toward their targets), named `clocks` whose tempo depends on mood, and an optional `think(self, scene, dt)` hook meant for reacting to other characters.
- `engine/warp.js`: `WarpMesh` is a grid of about 12px cells. Pins pull vertices with a Gaussian falloff, and sparse weights are computed once.
- `engine/renderer.js`: WebGL1. It draws each entity's mesh with premultiplied alpha, in depth order.
- `engine/motion.js`: time-shaping helpers (`breath`, `sigh`, `taps`, `keyframes`, `ease`).
- `drawings/<name>.js`: one data file per drawing. It holds `src`, backdrop pins, and `characters`, each with a `cutout` polygon, `moods`, `clocks` and `pins` (`{ name, at, radius, move(clock, mood) -> [dx, dy] }`). **All coordinates, radii and motion amplitudes are in the source drawing's pixels.** The engine converts them to working and local space. Optional fields:
  - `resolution` works on a scaled-down copy of a large source.
  - `baseScale` sets the drawing's scale on the floor's middle line, and `anchor` its ground point in source px. Both are needed for `at` placement.
  - `ink` and optional `fill` give the drawing's flat colours; paper is sampled from the corner. `recolor` reads every pixel as a blend of its two nearest palette colours, so antialiasing survives.
  - `adapt: { paper, ink }` swaps the drawing's own paper or ink colour for the scene's. Characters get the scene's paper, which keeps their bodies opaque. An adapted backdrop's paper turns **transparent** instead, so a non-primary drawing can bring its props, like composition03's scrolls, without a paper rectangle.
- `main.js`: builds the scene. **World units are plantMum's drawing pixels**, and the view height is her room's 1460. Everyone except the room is placed with `at`. The user's hand-tuned positions were converted to matching ground points. Stepping keeps the user's manual `depth: 0.7`, which puts her behind Plant mum. Put new drawings further right to extend the strip. Characters:
  - Plant mum, in her room in the middle.
  - Legs up (`lifeDraw05`), to the right. The user placed her by hand.
  - Stretching / Thinking (`lifeDraw02`), to the left. One model in **two poses**: she stands where the stretching pose was drawn and turns around into the thinking pose and back. Her slate paper is swapped for cream, and her navy line is kept.
  - Twisting and Reaching (`composition03`), at the far right. They're red-filled with black outlines, threaded through black scrolls. The scrolls are a transparent backdrop with a travelling wave that fades out near the dancers, so the scrolls don't kink where they meet the cutouts.
  - Stepping (`composition01`). She's coral with sketchy black line, seen from behind mid-step. Her drawing's abstract script is her **second pose**: with `transition: 'flicker'` she flickers into the script for under a second (the script pose has a short random `hold`), then back. The script pose uses `paper: 'clear'`, so only its strokes show. She uses a list of fill colours (body, script, the script's green flecks) and is loaded with `backdrop: false`.
  - Leopardskin (`leopardskin`, the file is spelled `leaopardskin copy.png`), right of the dancers. One model in **three poses**: reclining, perching, kneeling. She turns between them in that order, at the same cadence as Stretching / Thinking. Her pose anchors are her **hips**, so her hips stay put through turns, and her character-level `anchor` (the floor point) still sets draw order. Her limbs start reaching 1.2 s before each flip (`turnLead`). She's blue halftone with navy outline on pink. The pink halftone dots inside her become cream along with the paper. Her cutouts are traced in ink mode, because fill mode cuts into the sparse halftone.
- `ui/panel.js`: builds one fieldset of mood sliders per character, shown only while that character is on screen, plus scene controls (Pause, Show pins, Speed).
- `ui/scroll.js`: side-scroll input. Mouse wheel and trackpad, dragging the stage, and arrow or A/D keys (held keys glide). It also toggles the ‹ › edge hints.

**Adding a drawing:** create `drawings/<name>.js`. If the figures stand alone on plain paper, `tools/trace_cutout.py` traces a cutout for each one automatically, ordered left to right. If they're filled with a colour and tangled up with other ink, use `--figure-color R,G,B` to find them by fill instead. It needs opencv-python-headless and numpy, which aren't installed system-wide, so use a venv. It also prints the paper and ink colours and can write a preview. Otherwise, trace the polygon by hand with a few px of margin, and hug tightly wherever the figure touches other objects so no piece of them moves with her. Then load it in `main.js`. Check the result with `?still` and Show pins. Pins whose falloff crosses the cutout edge make the backdrop's lines kink at the seam, so keep strong motion away from where the cutout meets other lines.

## Earlier artefacts

- `lying-around.html`: the original single-file prototype made in the Claude app, now superseded by `index.html`. The drawing is embedded as a base64 data URI on one line of about 280 KB, so don't Read the whole file.
- `getting-up.gif`: a reference animation of a figure getting up. There is no source for it in the repo.

## What the prototype gets right (keep the feel)

- **Smooth mesh warp, not rigging.** The image is mapped onto a fine grid of points, about 85×99 vertices drawn with WebGL. "Pins" (`[x, y, radius, motion(t) → [dx, dy]]` in image pixels) move over time. Each grid vertex moves by a mix of the nearby pins' offsets, weighted by Gaussian falloff, and the weights are computed once at startup. Because the influence fades smoothly with distance, the lines bend instead of breaking.
- **Personality from layered timing.** Motion is a pure function of `t` built from small pieces: slow breathing (about 4.4 s), a deep sigh every 13 s in which the head drops back, a lazy keyframed knee flop with the thigh and shin following partway, and short bursts of foot flexes and finger drums. Background elements barely move, or don't move at all. The plants sway slightly, while the floor, the vases and the quote stay still.
- **Tuning controls.** "Boredom" scales how big the movements are, "Speed" scales time, and "Show pins" displays the control points as they move. The pin display is the main tool for placing and checking pins.
- **Mood inputs (the user likes this idea).** Controls like "Boredom" that change a character's current mood should carry forward. Keep them simple: a few sliders or toggles per character, or for the whole scene, that change how the characters move and behave. Don't build an elaborate emotion system.

## Still open

- **Behaviour states.** Motion is still a set of fixed loops shaped by mood. Poses can switch, but only by turning on a timer, and only between poses drawn as separate figures. Reacting to other characters through `think` isn't built yet.
- **Large moves.** A mesh warp only bends a drawing a little. Big pose changes, like getting up, will need another approach, such as several drawings per character or swapping poses.
- **Backdrop gaps.** If a character moves far from where it was drawn, the paper-filled hole in its original backdrop shows, because the rug lines under it were never drawn.
