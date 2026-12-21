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
updated: 2026-12-21
---

# 3D form demo

- `src/three/skeleton.ts`: forward kinematics in plain TypeScript. A `Pose` is joint angles in degrees (shoulder flexion `sf`, abduction `sa`, swing `sy`, twist `tw`, elbow `el`; hip `hf`, `ha`, knee `kn`, ankle `an`; whole-body `pitch`, spine `lean`). `plant` stands a figure on the floor without sliding its feet.
- `src/three/anims.ts`: one `Spec` per exercise key: the stretched pose `a`, the squeezed pose `b`, how it touches the floor, what it holds (`grip`), equipment (`props`) and which body parts glow (`hi`). Cycling and walking are `loop`s; the plank is a `hold`. `legTo` is two-bone IK that keeps feet on the bike pedals.
- `src/lib/tempo.ts`: the rep rhythm from the plan: 1 s drive, a squeeze, 3 s controlled lowering, a short stretch.
- `src/three/rig.ts`: the figure (capsules built at their real lengths), the floor and the equipment.
- `src/three/FormStage.tsx`: the WebGL stage. Lazy-loaded; draws only while visible and playing; pixel ratio capped at 1.75 (1 in battery saver, which also caps at 30 fps). Drag to orbit, pinch or scroll to zoom, camera presets ease into place.

## Adding a demo

Add a `Spec` to `ANIMS` with the key used in the plan's `anim` field. Run `npm test` (feet on the floor, nothing below it, finite joints). For a visual check, open the run of the Check workflow on the pull request: its "screens" download has a picture of every demo.
