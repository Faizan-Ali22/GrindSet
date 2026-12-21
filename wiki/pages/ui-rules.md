---
title: UI rules
category: architecture
summary: The checklist every GrindSet screen meets for a phone used between sets, and the design tokens to use.
sources:
  - docs/adr/0004-original-look-dark-only.md
  - docs/adr/0005-ui-rules-for-the-gym.md
related:
  - architecture-overview
updated: 2026-12-21
---

# UI rules

- Tap targets at least 44 × 44 px; set checks and steppers are 48 px tall.
- Text at least 12 px; the dock labels (11 px) are the only exception.
- Logging a set as suggested is one tap: empty fields take the suggestion.
- The rest timer stays visible above the dock (and above an open exercise) while it runs, with +15s and skip.
- The phone's back button closes an open exercise before it leaves the app.
- "Keep screen on" holds the screen on only while an exercise or the rest timer is open, never just because the app is.
- Numbers use the mono font with tabular figures (`tnum`), so they don't jump as they change.
- Colours come from the tokens in `src/index.css` (`bg`, `panel`, `line`, `ink`, `muted`, `faint`, `volt`, `ember`, `bad`). Panels use `hud` (and `hud-ticks` for the one main panel on a screen); small captions use `label`; big headings use `display`.
- Motion respects the phone's reduced-motion setting (`MotionConfig reducedMotion="user"` and the CSS rule in `src/index.css`).
- Reusable parts are in `src/components/ui.tsx`: `Btn`, `IconBtn`, `Stepper`, `Toggle`, `Segmented`, `Blocks`, `Panel`.
