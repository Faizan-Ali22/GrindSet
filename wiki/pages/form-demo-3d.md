---
title: 3D form demo
category: systems
summary: How the 3D coach figure is posed, drawn and kept light on a phone, and how to add a demo for a new exercise.
sources:
  - code on branch feat/app-v1 (2026-12-21)
  - docs/adr/0003-procedural-3d-coach.md
related:
  - plan-data
  - architecture-overview
updated: 2026-12-23
---

# 3D form demo

- `src/three/skeleton.ts`: forward kinematics in plain TypeScript. A `Pose` is joint angles in degrees (shoulder flexion `sf`, abduction `sa`, swing `sy`, twist `tw`, elbow `el`; hip `hf`, `ha`, knee `kn`, ankle `an`; whole-body `pitch`, spine `lean`). `plant` stands a figure on the floor without sliding its feet.
- `src/three/anims.ts`: one `Spec` per exercise key: the stretched pose `a`, the squeezed pose `b`, how it touches the floor, what it holds (`grip`), equipment (`props`) and which body parts glow (`hi`). Cycling and walking are `loop`s; the plank is a `hold`. `legTo` is two-bone IK that keeps feet on the bike pedals.
- `src/three/alt-anims.ts`: the demos for the alternatives. A `path` gives the exact pose at any point of the rep, for moves where hands or feet must stay put (push-ups, squats, lunges, step-ups): `src/three/ik.ts` works out the arm and leg angles, at 17 points the first time the demo opens, and blends between them. `ground: 'hands'` hangs the figure from a bar and `'knees'` kneels it.
- `src/lib/tempo.ts`: the rep rhythm from the plan: 1 s drive, a squeeze, 3 s controlled lowering, a short stretch. Each phase follows a minimum-jerk curve (how people actually move a weight: it starts and stops gently, with no sudden pick-up), and in lifts where the trunk moves the arms trail it by a fraction of a second (`ARM_LAG`).
- `src/three/body.ts`: the body's shapes. Arms, legs and neck are lathed along muscle profiles (thicker at the belly, narrow at the joint); torso and pelvis are scaled shells; chest, shoulders, traps, glutes, knees, elbows, head, jaw and nose are rounded pieces.
- `src/three/rig.ts`: the figure (parts built at their real lengths, wearing a T-shirt, shorts and trainers, with hair), the floor grid in the theme's colour and the equipment. The torso breathes slowly between reps. Matte parts use Lambert shading, which is far cheaper per pixel than the physical material and looks the same on cloth; skin and metal keep the physical one.
- `src/three/FormStage.tsx`: the WebGL stage. Lazy-loaded; draws only while visible and playing; filmic tone mapping, a warm key light, sky/floor fill and a rim light in the theme's colour (two directional lights, no more). Pixel ratio capped at 1.5 (1 in battery saver, which also caps at 30 fps); if frames come slower than about 21 ms on average (under about 48 a second), it steps the resolution down by 0.25 at a time to no less than 0.75, so a slow phone gets a softer picture instead of a stuttering one. `npm run perf` measures the coach doing reps and reports the ratio it ended on. Drag to orbit, pinch or scroll to zoom, camera presets ease into place.

## Adding a demo

Add a `Spec` to `ANIMS` with the key used in the plan's `anim` field. Run `npm test` (feet on the floor, nothing below it, finite joints). For a visual check, open the run of the Check workflow on the pull request: its "screens" downloads have a picture of every demo.
