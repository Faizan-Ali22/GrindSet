---
title: 3D form demo
category: systems
summary: How the anatomical 3D coach is made, lit, moved and kept light on a phone, and how to add a demo for a new exercise.
sources:
  - docs/adr/0009-anatomical-coach.md
related:
  - plan-data
  - architecture-overview
  - offline-and-deploy
updated: 2027-01-01
---

# 3D form demo

A grey anatomical body does every exercise, with the working muscles in red. The body, 92 of the 104 movements and the equipment come from talktofit-3d-exercises (MIT; its gym machines from gym3d, MIT); the other 12 movements are made from those.

## Making the files

- `tools/coach/exercises.json`: one line per exercise key: the movement it comes from, whether it is a rep, a `loop` or a `hold`, whether the source starts at the squeeze or the stretch, and a `view` when the working muscle is best seen from somewhere else.
- `tools/coach/custom.py`: the 12 movements the source doesn't have, each a short function that changes one it has.
- `tools/coach/muscles.py`: which triangles of the skin belong to which muscle.
- `tools/coach/library.py` reads the source; `tools/coach/convert.py` writes `public/coach/` and the list `src/three/files.json`. Numbers become 16-bit steps, zipped, and each file is named after its content.

## Drawing them

- `src/data/muscles.ts`: the muscles of every exercise, hardest working first, with how strongly each lights up from 0 to 1, and the moves that light one side only.
- `src/three/coach.ts`: loads and unpacks files, each once.
- `src/three/motion.ts`: where the joints and machine parts are at a moment. `placeAt` maps GrindSet's rep rhythm (`src/lib/tempo.ts`: 1 s drive, squeeze, 3 s lowering, stretch) onto the movement.
- `src/three/paint.ts`: how red each point of the skin is, with soft edges between muscles.
- `src/three/figure.ts`: the body and equipment in three.js. The skin is bent in the vertex shader, so a frame costs the processor only the joints.
- `src/lib/warm.ts`: once Today has settled, loads the day's demos and draws the first one out of sight, so a tap shows it at once. Opening the list of alternatives loads theirs. Not with data saver on, or with the 3D demo off.
- `src/three/FormStage.tsx`: the stage. One WebGL canvas, kept when the exercise sheet closes and used again for the next demo, because making it and the graphics card's programs is the slowest part. The materials in `src/three/figure.ts` are never disposed, for the same reason. Draws only while visible and playing; two directional lights, no more. Pixel ratio capped at 1.5 (1 in battery saver, which also caps at 30 fps) and stepped down by 0.25 to no less than 0.75 when frames come slower than about 21 ms; a phone that still can't keep up gets the next demo without smoothed edges, which halves the work. `npm run perf` measures it. Drag to orbit, pinch or scroll to zoom.

## Adding a demo

1. Get a copy of the source project (commit 81c9cb3 is the one used) and find the movement in it, or write one in `tools/coach/custom.py`.
2. Add the key to `tools/coach/exercises.json` and its muscles to `src/data/muscles.ts`.
3. Run `python3 -I tools/coach/convert.py <folder of the source project>` (needs numpy and Pillow).
4. Run `npm test`, and look at the demo itself: the "screens" downloads of the Check workflow have a picture of every one.
