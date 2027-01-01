---
title: Plan data
category: systems
summary: The 5-day split, warm-up, finisher and daily rules as data, and the rules for changing them without breaking saved logs.
sources:
  - Faizan's workout-plan.html (2026-12-21)
  - code on branch feat/app-v1 (2026-12-21)
related:
  - progress-and-xp
  - form-demo-3d
  - alternatives
updated: 2026-12-23
---

# Plan data

`src/data/plan.ts` holds the plan exactly as Faizan wrote it: Push, Pull, Legs, Upper, Lower on five days in a row, then two days of active rest. The plan holds no weekdays: `dayFor(date, startDay)` in `src/lib/schedule.ts` places Push on the weekday chosen in Settings (`settings.startDay`, Monday by default) and the rest follow from it, and `weekdaysOf` gives each day's weekdays for the Week screen. Saved sessions keep their own day, so changing the Push day never changes old logs. The plan also holds the warm-up (5 min cycling) and finisher (15 min incline treadmill) done every training day. `src/data/rules.ts` holds the six daily rules shown on the Week screen.

## Fields that matter

- `id`: saved logs point at it. Never rename one; add a new exercise with a new id instead.
- `scheme`: as written ("2–3 × 10–12"). `minSets` reads the lowest set count from it, and `targetRange` reads the rep range, in `src/lib/schedule.ts`.
- `restSec`: what the rest timer counts after a set.
- `anim`: the 3D demo, and the key for history, so the same lift on two days (incline press on Push and Upper) shares its progress.
- `optional`: doesn't count toward clearing the day (pec fly).
- `unilateral`: shows "start with your weaker side" using the side set in Settings.
- `unit`: `sec` for the plank, `min` for cardio, `steps` for the rest-day walk; reps otherwise.

## Changing the plan

A new lift also needs alternatives: `src/lib/swaps.test.tsx` fails until its `anim` has at least three in `src/data/alternatives.ts` (see [alternatives](alternatives.md)).

Edit the data, then run `npm test`: `src/lib/schedule.test.ts` checks ids are unique, every exercise has a 3D demo, `src/three/coach.test.ts` that it has its muscles, and the Push day still reads as written. Update that test on purpose when the plan changes.
