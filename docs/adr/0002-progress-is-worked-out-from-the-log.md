# 0002: XP, levels, streaks and records are worked out from the log, never stored

- Status: accepted
- Date: 2026-12-21

## Context

The RPG layer (XP, levels, tiers, records, the daily quest) has to stay true when a set is unticked, a session is edited or a backup is restored. A stored XP total would drift from the log after any of those.

## Decision

`src/lib/progress.ts` recomputes everything from `AppData.sessions` each time: XP per session (`sessionXp`), records in date order (`records`), level from total XP (`levelOf`), streak (`streak`) and the week view (`weekStatus`). Nothing about progress is saved.

## Consequences

- Editing any past set changes XP and records right away, both up and down.
- Changing an XP rule (`XP` in `progress.ts`) rewrites everyone's level the same way, which is fine for one user.
- The work is cheap (a few hundred sessions a year), so no caching is needed yet.
