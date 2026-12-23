---
title: Alternatives
category: systems
summary: What replaces each exercise when it isn't possible, how a swap is chosen and saved, and the studies behind the impact lines.
sources:
  - Faizan's request (2026-12-23), with his own four swaps
  - docs/adr/0008-alternatives-log-under-their-own-id.md
  - the studies listed below
related:
  - plan-data
  - progress-and-xp
  - form-demo-3d
updated: 2026-12-23
---

# Alternatives

Every exercise of every day, the warm-up, the finisher and the rest-day walk included, has at least three alternatives.

- `src/data/moves.ts`: the movements (name, gear, position, cues, starting weight). Keys are saved in logs: never rename one.
- `src/data/alternatives.ts`: which movement can replace which plan lift, how close it is (`fit`) and what it does for muscle. Keyed by the lift's `anim`, so the same lift on two days has the same list. The fat-loss line comes from the size of the lift unless the entry has its own.
- `src/lib/swaps.ts`: the choice for a slot (`active`), any exercise by its logged id (`exerciseById`), and the sets of a slot whichever version did them (`slotDone`).
- `src/components/SwapPanel.tsx`: "Can't do this one?" under the 3D demo.

Rules the tests hold: Faizan's own swaps come first; no stand-in is already in that day's plan or offered for two exercises of the same day; the number of sets is always the plan's; each has its own 3D demo.

Body-weight moves log reps only. On the assisted pull-up a heavier stack means more help, so a weight there would be read backwards.

## Where the impact lines come from

| Claim | Source |
|---|---|
| Machines and free weights build similar muscle | Haugen 2023, systematic review and meta-analysis, PMC10426227 |
| Overhead triceps work grew the triceps more than arms-down work | Maeo 2022, 12 weeks (read through a summary by Biolayne, not the paper itself) |
| Side delts grew the same with cables and dumbbells | 2025, 8 weeks, 24 trained lifters, PMC12277279 |
| Seated leg curl grew hamstrings more than lying | Maeo 2021, 12 weeks, PMC7969179 |
| Standing calf raise far better than seated for the gastrocnemius | Kinoshita 2023, 12 weeks, PMC10753835 |
| Biceps grew about the same with the arm in front or behind | 2025, 10 weeks, untrained men, PMC11906226 |
| Push-ups grew chest and triceps like a light bench press | Kikuchi 2017, 8 weeks, 18 men, at a matched light load |
| One leg at a time builds as much muscle as two | Kassiano 2025, meta-analysis, nine studies |
| Same lat work whichever pulldown grip | 2025 muscle-activity study of seven grips, PMC12452428 |
| Straight-arm pulldown, not a pullover, for the lats | Muyor 2022: the pullover works the chest more, so it isn't offered |
| Inverted row: high back activity, lowest load on the spine | Fenwick 2009 |
| Rear delts on the reverse pec deck; pec deck close to the bench press; kickbacks above pushdowns | muscle-activity studies, including the American Council on Exercise's |
| Step-ups highest for glute activity | Neto 2020, systematic review, PMC7039033 |
| Trap bar: a little more quads, less lower back and hamstrings | Stronger By Science review of the studies |
| Romanian deadlift: same hamstrings, much less quads | Lee 2018, PMC6323186 |
| Front of the thigh grew from reverse Nordics | 8-week study, through Stronger By Science |
| Dumbbell shoulder press: more front delt than a bar; more weight seated than standing | Saeterbakken 2013 |
| No exercise burns fat from one spot | 2022 meta-analysis, 13 studies |
| Lifting keeps muscle while fat is lost | Lopez 2022, meta-analysis of 114 trials, PMC9285060 |
| Cross-trainer and easy rowing burn less than a steep walk, stairs at least as much | 2024 Compendium of Physical Activities; the incline walk is worked out with the ACSM walking equation |

Muscle-activity (EMG) studies show how hard a muscle works in a set, not how much it grows, so those lines say "activity". Lines without a study in the table (a machine is easier to balance, a dumbbell fly has little tension at the top) are general training knowledge about how the exercise works.
