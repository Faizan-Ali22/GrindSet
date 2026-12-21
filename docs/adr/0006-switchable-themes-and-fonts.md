# 0006: Switchable colour themes and new fonts

- Status: accepted
- Date: 2026-12-21

## Context

Faizan wanted GrindSet to look more its own than lime on black, and to switch between several looks from Settings. He also asked for a new font.

## Decision

- Five themes, picked in Settings > Theme and saved in `settings.theme`: Volt (lime on black, the default), Oxblood (brass on dark wine), Forge (orange on charcoal), Steel (blue on navy) and Chalk (red on chalk white, the one light theme).
- Each theme is a `[data-theme="…"]` block in `src/styles/tokens.css` that sets every colour token. `applyTheme` in `src/lib/themes.ts` puts `data-theme` on `<html>` and updates the status bar colour; a small script in `index.html` does the same before the app loads, so there's no flash of the wrong theme. The 3D coach reads `--color-volt` for its highlight and rim light when a demo opens.
- Fonts: Big Shoulders Display for headings and big numbers, Archivo for reading text, JetBrains Mono for labels and figures. One variable Latin woff2 each, about 35 KB.

## Consequences

- A new colour token has to be added to every theme block; `src/styles/kit.test.ts` fails otherwise.
- Chalk is light, so components must use tokens for every colour (never assume a dark background).
- CI screenshots every theme's Today screen, picker and one 3D demo.
