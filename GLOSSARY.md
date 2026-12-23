# GrindSet glossary

The words GrindSet uses on screen and in code. Use them in issues, pull requests, tests and the wiki. Code names are in brackets.

## Training

- **Plan**: the 5-day split in `src/data/plan.ts`: Push, Pull, Legs, Upper, Lower, and two Rest days. Push falls on the weekday chosen in Settings (**Push day**, Monday by default) and the rest follow.
- **Day** (`Day`): one day of the plan. Its `label` is the one word on tabs (Push).
- **Exercise** (`Exercise`): one entry in a day, with its scheme, rest, cues and 3D demo.
- **Lift** (`anim`): the movement behind an exercise. Two exercises with the same lift (incline press on Push and Upper) share history and records.
- **Scheme**: sets × reps as written in the plan ("3 × 8–12").
- **Set** (`SetLog`): one logged set: weight (`w`, kg), reps or seconds (`r`) and whether it's ticked (`done`). Only ticked sets count.
- **Session** (`Session`): everything logged on one calendar day.
- **Alternative / Swap** (`Alt`, `Move`): what to do when a plan exercise isn't possible. The plan's exercise is the **slot**; the **stand-in** does its sets under its own id (`d1_1__smith_incline_press`), so the two never share weights or records.
- **Fit** (`Fit`): how close a swap is: Full swap, Close swap, Partial swap or Upgrade.
- **Warm-up / Finisher**: the 5 min cycling before and 15 min incline treadmill after every training day.
- **Weaker side**: the side that goes first on one-arm and one-leg exercises (Settings).

## Progress

- **XP**: points for ticked sets, the warm-up and finisher, clearing the day and records.
- **Level / Tier**: level from total XP; tiers are Rookie, Iron, Steel, Titan and Apex.
- **Daily quest**: today's required exercises. **Cleared** means each has its minimum sets ticked.
- **Record** (PR): a session that beats every earlier set of a lift.
- **Streak**: training days in a row with anything logged; rest days with nothing logged don't break it.
- **Aim**: the progressive overload suggestion shown above the sets.
