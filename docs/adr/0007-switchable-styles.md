# 0007: Switchable styles, in CSS only

- Status: accepted
- Date: 2026-12-21

## Context

Faizan wanted to switch the app's whole look, not just its colours: the original HUD look, brutalism, liquid glass, cyber, cartoon, glassmorphism and minimalism, with no cost to speed on a mid-range Android phone.

## Decision

- Settings > Style picks one of seven styles, saved in `settings.style` and put on `<html>` as `data-style` (also by the boot script in `index.html`). Styles and colour themes are independent, so any style works with any theme.
- Every style is plain CSS in `src/styles/styles.css`: it changes the radius tokens (`--radius-control`, `--radius-panel`, `--radius-chip`, `--radius-bar`), the line colours, and the look of a few hook classes (`.hud`, `.hud-ticks`, `.btn`, `.btn-volt`, `.field`, `.seg`, `.bar`, `.display`, `.label`). No script runs per style.
- Rules that must beat Tailwind utilities (border widths, shadows, glass fills) sit in `@layer styles`, which comes after `utilities`. The kit's own classes moved into `@layer components`, so a utility on the same element (a state colour) still wins.
- Glass styles blur only the top bar, the dock and the one main panel; other panels are a see-through fill. Without backdrop-filter support, or with reduced transparency asked for, they fall back to solid panels.

## Consequences

- Components use `rounded-control`, `rounded-panel`, `rounded-chip` or `rounded-bar`, never a pixel radius, and the hook classes on buttons, fields and panels, so a style can reach them.
- Settings previews each style by rendering a tiny panel inside an element with that `data-style`.
- CI screenshots every style's Today, Progress and an exercise.
