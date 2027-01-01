# 0003: A procedural 3D coach figure, loaded only when a demo opens

- Status: replaced by [0009](0009-anatomical-coach.md) (the files named here are gone; loading only when a demo opens still holds)
- Date: 2026-12-21

## Context

The original plan file showed each exercise as a 3D figure. A rigged character model would mean large files, licensing questions and a separate animation per exercise. The phone has to keep the rest of the app smooth while the demo plays.

## Decision

- The figure is built from capsules and boxes (`rig.ts`) and posed by our own forward kinematics (`skeleton.ts`), with no three.js in the pose math so it can be tested.
- Each exercise is two poses (the stretch and the squeeze) blended on the plan's tempo, or a loop for cycling and walking (`anims.ts`).
- three.js and the stage (`src/three/FormStage.tsx`) load with `React.lazy` only when an exercise opens, draw only while on screen, and can be set to battery saver or turned off in Settings.

## Consequences

- A new exercise needs a pose pair in `ANIMS`; `anims.test.ts` checks every demo stays on the floor and the plan test checks every exercise has one.
- The figure is a mannequin, not a person: no faces, no likeness, no outside art.
