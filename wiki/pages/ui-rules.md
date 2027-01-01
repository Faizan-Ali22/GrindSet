---
title: UI rules
category: architecture
summary: GrindSet's design document - the jobs each screen serves, the look and its tokens, button roles, and the checklist every screen meets for a phone used between sets.
sources:
  - docs/adr/0004-original-look-dark-only.md
  - UI review of the live app (2026-12-21)
  - docs/adr/0005-ui-rules-for-the-gym.md
related:
  - architecture-overview
updated: 2026-12-21
---

# UI rules

## Jobs each screen serves

| Job, in Faizan's words | Screen | Its one question | Primary action |
|---|---|---|---|
| What do I train today? | Today | What's next? | Up next card |
| Do this exercise right and log it | Exercise | How do I do it, what do I lift? | Tick the set |
| Rest the right time | Rest timer | When's my next set? | +15s or skip |
| See the week and the rules | Week | Where am I in the split? | Train a day |
| Am I progressing and losing fat? | Progress | Is the trend going the right way? | Log today's weight |
| Set it up, keep my data safe | Settings | Is it set up how I like? | Backup |

## Look

Panels with hairline borders and corner ticks on the one main panel, one accent (the `volt` token) for what you press and what you've done, `ember` for warnings and records, condensed uppercase headings (Big Shoulders Display), mono numbers (JetBrains Mono), Archivo for reading. Sixteen themes (Volt, Oxblood, Forge, Steel, Chalk, Dusk, Lagoon, Mono, OLED, Phoenix, Crimson, Abyss, Electric, Midnight, Matcha, Sakura; Chalk, Matcha and Sakura are light, OLED is true black) set the colour tokens; see `docs/adr/0006-switchable-themes-and-fonts.md`. Seventeen styles (HUD, Brutal, Liquid glass, Cyber, Cartoon, Glass, Minimal, Clay, Paper, Terminal, Pixel, Tactile, Bento, Neubrutalism, Memphis, Gen Z chaos, Motion) change shapes, outlines, shadows and glass on top of any theme; see `docs/adr/0007-switchable-styles.md`. Use `rounded-control`/`rounded-panel`/`rounded-chip`/`rounded-bar` (never a pixel radius) and the hook classes `.hud`, `.btn`, `.field`, `.seg`, `.bar` so a style can reach a new part. Volt marks both actions and finished sets: a deliberate choice for a training log, where "done" is the goal, recorded in `docs/adr/0004-original-look-dark-only.md`.

## Checklist

- Tap targets at least 44 × 44 px; set checks and steppers are 48 px tall.
- Text at least 12 px; the dock labels (11 px) are the only exception.
- Logging a set as suggested is one tap: empty fields take the suggestion.
- The rest timer stays visible above the dock (and above an open exercise) while it runs, with +15s and skip.
- The phone's back button closes an open exercise before it leaves the app.
- "Keep screen on" holds the screen on only while an exercise or the rest timer is open, never just because the app is.
- Numbers use the mono font with tabular figures (`tnum`), so they don't jump as they change.
- Colours come from the tokens in `src/styles/tokens.css` (`bg`, `panel`, `line`, `ink`, `muted`, `faint`, `volt`, `ember`, `bad` and their washes). No raw colour in a component or in `src/styles/kit.css` (`src/styles/kit.test.ts` checks the kit). Each theme is a `[data-theme]` block in `tokens.css` that must set every colour token (the kit test checks). Chalk, Matcha and Sakura are light (listed in `LIGHT` in `src/lib/themes.ts`), so never assume a dark background. The 3D coach (`src/three/figure.ts`) is the one place with raw colours, because WebGL materials can't read CSS. A working muscle is the same red in every theme, and the muscle names under the stage use it through `--worked`. Panels use `hud` (and `hud-ticks` for the one main panel on a screen); small captions use `label`; big headings use `display`.
- Counts sit in one strip, not a grid of big tiles. Selected chips and segments carry a border as well as a fill, so they still show in high-contrast mode.
- Exercise names wrap; nothing a person reads is cut off with an ellipsis.
- Motion respects the phone's reduced-motion setting (`MotionConfig reducedMotion="user"` and the CSS rule in `src/index.css`).
- Speed on a mid-range phone: no `background-attachment: fixed` (the page backdrop is `body::before` on its own fixed layer); no backdrop blur outside the Glass and Liquid glass styles, and there only on the top bar, the dock and the main panel; state that changes several times a second (the rest timer's seconds) lives in its own context so only the part that shows it re-renders. Check with `npm run perf`, or the Check workflow's `perf` input, which measures this build and the live site on a 4x slower CPU.
- Reusable parts are in `src/components/ui.tsx`: `Btn`, `IconBtn`, `Stepper`, `Toggle`, `Segmented`, `Blocks`, `Panel`.
- Feedback that feels good stays on transform and opacity: the ring out of a ticked set (`.tick-ring`), progress blocks growing in (`.block-on`), the sweep over the quest-cleared line (`.cleared`). All in `kit.css`, all cut by reduced motion.
- An infinite animation (Terminal's cursor, Motion's drifting glow) gets its own `animation: none` under reduced motion: the global rule only shortens animations, which makes an infinite one flicker.
