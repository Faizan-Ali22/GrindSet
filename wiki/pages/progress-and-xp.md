---
title: Progress and XP
category: systems
summary: How XP, levels, tiers, records, the streak, the daily quest and progressive overload suggestions are worked out from the log.
sources:
  - code on branch feat/app-v1 (2026-12-21)
  - docs/adr/0002-progress-is-worked-out-from-the-log.md
related:
  - plan-data
  - architecture-overview
  - alternatives
updated: 2026-12-23
---

# Progress and XP

All in `src/lib/progress.ts`, recomputed from `sessions` every time (see [decisions](decisions.md)).

- **XP** (`XP`): 10 a ticked set, 20 warm-up, 30 finisher, 100 for clearing a training day (40 for the rest-day walk), 25 a record.
- **Clearing a day** (`isCleared`): every non-optional exercise has at least its minimum sets ticked. Sets done with a stand-in count too (`slotDone` in `src/lib/swaps.ts`); its weights, records and suggestions stay its own.
- **Level** (`levelOf`): level n starts at 50 × n × (n − 1) XP, so each level needs 100 more than the last. A full training day is about 300 XP.
- **Tier** (`tierOf`): Rookie 1, Iron 5, Steel 10, Titan 20, Apex 35.
- **Record** (`records`): a session whose best set beats every earlier set of that lift. Weighted sets compare by estimated one-rep max (Epley: weight × (1 + reps ÷ 30)); unweighted ones by reps or seconds. The first time a lift is logged is never a record.
- **Week strip** (`weekStatus`): each day is named by the workout done, or picked for today; days with nothing logged show the planned one.
- **Streak** (`streak`): training days in a row with anything ticked. Weekends neither count nor break it, and today counts only once something is logged.
- **Progressive overload** (`suggest`): if every set last time reached the top of the rep range, add 2.5 kg and drop to the bottom of the range; otherwise keep the weight and add a rep (or 5 seconds on the plank). The suggestion fills empty fields as faint numbers and is used when a set is ticked with fields left empty.
- **Faint numbers while logging** (`ghostsFor`): a weight typed on one set carries down to the sets after it; reps come from the suggestion. On an empty field, + starts from `startWeight` (20 kg for barbell lifts, 5 kg for light dumbbell lifts, 40 kg on the leg press, 10 kg otherwise).
- **Body weight** (`weightTrend`): change over the last 4 weeks.
- **Backup reminder** (`backupDue` in `src/lib/backup.ts`): shown on Today once there are 3 workouts and no backup in the last 14 days.
