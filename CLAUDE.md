# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project goal

The aim is to turn the user's hand-drawn line figure drawings into animated "characters". Several characters, each from a different drawing, live in the same space on screen and interact with each other. The user will keep adding drawings over time.

**The end goal matters most. The current files are concept art.** `lying-around.html` was a quick prototype made in the Claude app to show the vibe: a drawing that comes alive with subtle, characterful idle motion while its lines bend smoothly instead of breaking. It does not set the format, the stack or the architecture. Choose whatever tech and structure best serves a shared multi-character scene, such as a different renderer, a build setup, or separate asset files instead of embedded data URIs. Don't preserve the single-file HTML shape for its own sake.

## Current contents

- `lying-around.html`: the prototype, in one self-contained file with no dependencies. The drawing is embedded as a base64 PNG data URI on one line of about 280 KB, so don't Read the whole file. To print only the code:
  ```
  python3 -c "s=open('lying-around.html').read();i=s.index('data:image');print(s[:i]);print(s[s.index('\"',i+20):])"
  ```
  Serve the file from a local web server (for example `python3 -m http.server`) rather than opening it from disk. Opening it straight from disk didn't always work in the app's browser.
- `getting-up.gif`: a second animation of a figure getting up, at 627×730. There is no source for it in the repo.

There is no build, lint or test setup yet.

## What the prototype gets right (keep the feel)

- **Smooth mesh warp, not rigging.** The image is mapped onto a fine grid of points, about 85×99 vertices drawn with WebGL. "Pins" (`[x, y, radius, motion(t) → [dx, dy]]` in image pixels) move over time. Each grid vertex moves by a mix of the nearby pins' offsets, weighted by Gaussian falloff, and the weights are computed once at startup. Because the influence fades smoothly with distance, the lines bend instead of breaking.
- **Personality from layered timing.** Motion is a pure function of `t` built from small pieces: slow breathing (about 4.4 s), a deep sigh every 13 s in which the head drops back, a lazy keyframed knee flop with the thigh and shin following partway, and short bursts of foot flexes and finger drums. Background elements barely move, or don't move at all. The plants sway slightly, while the floor, the vases and the quote stay still.
- **Tuning controls.** "Boredom" scales how big the movements are, "Speed" scales time, and "Show pins" displays the control points as they move. The pin display is the main tool for placing and checking pins.
- **Mood inputs (the user likes this idea).** Controls like "Boredom" that change a character's current mood should carry forward. Keep them simple: a few sliders or toggles per character, or for the whole scene, that change how the characters move and behave. Don't build an elaborate emotion system.

## Constraints the prototype doesn't yet handle

The prototype assumes one image that fills the whole canvas, with the mesh and pins in that image's pixel space, and motion that runs on fixed loops. The multi-character goal needs more:

- Each character needs its own drawing, with its own texture, mesh, pins and behaviours in local coordinates.
- Each character needs a transform (position, scale, depth) into the shared scene.
- Characters need state and behaviours that can react to each other and switch over time, for example from lying around to getting up.
- There needs to be a repeatable way to add a new drawing as a character: isolate the figure from its background, place pins, and define its motions.
