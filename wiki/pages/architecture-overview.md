---
title: Architecture overview
category: architecture
summary: How GrindSet fits together - a Vite and React app with no server, data in localStorage, a lazy-loaded three.js coach and a service worker for offline use.
sources:
  - code on branch feat/app-v1 (2026-12-21)
related:
  - plan-data
  - progress-and-xp
  - form-demo-3d
  - offline-and-deploy
  - ui-rules
updated: 2027-01-01
---

# Architecture overview

GrindSet is a single-page app: Vite, React 19, TypeScript, Tailwind CSS 4 and Framer Motion, with three.js for the form demos. There is no server; see [decisions](decisions.md).

## Layers

- **Plan** (`src/data/plan.ts`, `src/data/rules.ts`): the 5-day split as data. See [plan data](plan-data.md).
- **Model** (`src/lib/types.ts`): one `AppData` object with `sessions` keyed by local date, `weights` and `settings`.
- **Storage** (`src/lib/storage.ts`, `src/lib/io.ts`): load, save and validate. Anything that doesn't fit the model is dropped, never trusted.
- **State** (`src/lib/store.tsx`): `DataProvider` and `useData()`. Every action saves right away.
- **Progress** (`src/lib/progress.ts`): XP, levels, records, streak, overload suggestions, all worked out from the log. See [progress and XP](progress-and-xp.md).
- **Timer** (`src/lib/timer.tsx`): the rest timer, counting to an end time so it survives the screen locking.
- **Screens** (`src/views/`): Today, Week, Progress, Settings; the exercise sheet is `src/components/ExerciseSheet.tsx`.
- **3D** (`src/three/`): loading, movement, muscle paint, the figure and the stage. Its data is in `public/coach/`, made by `tools/coach/`; which muscles light up is `src/data/muscles.ts`. See [3D form demo](form-demo-3d.md).

## Flow of a set

Tick a set in the exercise sheet -> `toggleSet` fills any empty field from the suggestion and saves -> the rest timer starts with the exercise's `restSec` -> `totalXp` and the HUD update -> crossing a level shows `LevelUp`.

## Where to start

Read `src/App.tsx` for the shell, then `src/views/Today.tsx` and `src/components/ExerciseSheet.tsx`.
