# 0004: An original look, dark only

- Status: partly superseded by [0006](0006-switchable-themes-and-fonts.md) (themes and fonts); the brand and vocabulary still stand
- Date: 2026-12-21

## Context

The first plan file borrowed names and styling from an existing anime. The app needs its own identity, and a gym is often dim, so a dark screen is easier to read between sets.

## Decision

- Brand and words are GrindSet's own: levels, XP, tiers named Rookie, Iron, Steel, Titan and Apex, and a "daily quest". No names, characters or terms from other works.
- One dark theme: graphite panels with hairline borders and corner ticks, one accent colour (volt `#c8f03c`) and ember `#ff7a45` for warnings and records. Barlow Condensed for headings, JetBrains Mono for numbers, the system font for reading text. Tokens are in `src/index.css`.

## Consequences

- No light theme to maintain.
- New screens reuse the `hud`, `label` and `display` classes and the `ui.tsx` parts rather than new colours.
