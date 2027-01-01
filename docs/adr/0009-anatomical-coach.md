# 0009: An anatomical coach that lights up the working muscles

- Status: accepted
- Date: 2027-01-01
- Replaces: 0003 (its loading rules stay: three.js and the stage load only when a demo opens)

## Context

Faizan wants every exercise and every alternative to show which muscles it trains, on a grey anatomical body with the working muscles in red. The old figure wore clothes and was made of simple shapes, so it could only tint whole limbs. Drawing a muscle-by-muscle body and 104 movements ourselves would not come close to the open source set that already has them: talktofit-3d-exercises (MIT, body included), with gym machines from gym3d (MIT).

## Decision

- Use that project's body, movements and equipment as data. 92 of our 104 movements are in it. The other 12 are made from its movements with other feet, arms or equipment (`tools/coach/custom.py`).
- Don't ship its player. `tools/coach/convert.py` packs the data into small files (`public/coach/`, 6.3 MB for everything) and our own stage draws them, so the look, the tempo (1 s up, 3 s down), the camera and the themes stay GrindSet's.
- The graphics card bends the skin. The processor only works out about 20 joints per frame.
- Which muscles light up, and how strongly, is our own table: `src/data/muscles.ts`.
- The demo files stay out of the service worker's first download. They are fetched in the background after the app has opened and kept across updates.
- The licence texts ship in `public/licenses.txt`, linked from Settings. Their project's name and logo appear nowhere else in the app.

## Consequences

- A new exercise needs an entry in `tools/coach/exercises.json` and in `src/data/muscles.ts`, and a run of the converter with a copy of the source project.
- The first start uses about 6 MB more data, once. With the phone's data saver on, each demo is saved when it's first opened instead.
- Browsers from before 2023 (no `DecompressionStream`) show the cues and the muscle names without the 3D demo.
- The figure is an anatomical model: no face, no likeness.
