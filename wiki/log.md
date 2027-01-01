# Grindset wiki log

Append-only record of wiki work, newest at the bottom. Never edit or delete earlier entries.
Each entry starts with `## [YYYY-MM-DD] action | title`, where action is `setup`, `ingest`, `query`, `lint` or `update`.
List of entries: `grep "^## \[" wiki/log.md`

## [2026-12-21] setup | Wiki created
- Added `raw/`, `pages/`, `index.md`, `log.md` and the `/wiki-ingest`, `/wiki-query`, `/wiki-lint` commands, copied from the SpendWise setup.
- No app code yet, so no pages yet.

## [2026-12-21] update | First app build
- Added pages for the architecture, UI rules, plan data, progress and XP, the 3D form demo, offline and deploy, decisions and known limits.
- Added five decision records in `docs/adr/` and `GLOSSARY.md`.

## [2026-12-21] update | First live review fixes
- Weights carry down to later sets; + on an empty field starts at a sensible weight (`src/lib/progress.ts`).
- Keep screen on only during an exercise or rest; Update banner for new versions (`src/lib/update.ts`); backup reminder (`src/lib/backup.ts`).
- Compact message where 3D isn't available; `.woff` fonts left out of the offline copy.

## [2026-12-21] update | Typing in number fields
- Body weight couldn't be typed: the field clamped to its 20 kg minimum after the first digit. `Stepper` in `src/components/ui.tsx` now keeps what you type, saves it once it reads as a number in range, takes a comma as the decimal point and tidies only when you leave the field.

## [2026-12-21] update | UI polish
- Today leads with an Up next card; rows show sets done as numbers. Exercise screen: shorter 3D stage on phones so the sets are on the first screen, one-line plan strip, names wrap. Progress: one stats strip, chart scales and dates, unlogged lifts folded into one line.
- Toggles are real checkboxes; selected chips keep a border. Tokens moved to `src/styles/tokens.css`, shared styles to `src/styles/kit.css` with a test for raw colours. `wiki/pages/ui-rules.md` now holds the jobs map and the look.

## [2026-12-21] update | Second live review fixes
- Up next points at the exercise in progress and skips an unticked warm-up once lifting has begun (`pickNext` in `src/views/Today.tsx`).
- Body weight shows no change until there are two weigh-ins (`weightTrend`); unlogged lifts are a count, not a list; the unit inside number fields is hidden from screen readers.

## [2026-12-21] update | Choose the Push day
- Settings > Push day picks the weekday Push falls on; Pull, Legs, Upper, Lower follow, then two rest days (`settings.startDay`, `dayFor(date, start)`, `weekdaysOf`, `weekStart(day, start)`). The plan data no longer holds weekdays.
- The Week strip starts on the Push day. The streak counts any logged day and skips unlogged rest days, so moving the Push day never breaks it with old logs.
- The streak's screen-reader label says "1 training day" for a single day.

## [2026-12-21] update | Switchable themes and new fonts
- Settings > Theme: Volt, Oxblood, Forge, Steel, Chalk (`src/lib/themes.ts`, `[data-theme]` blocks in `src/styles/tokens.css`, boot script in `index.html`, 3D highlight from `--color-volt`). ADR 0006.
- Fonts: Big Shoulders Display (headings), Archivo (body), JetBrains Mono (labels); Barlow Condensed removed.
- The design-kit test had been reading empty stylesheets (Vitest hands CSS `?raw` imports over empty unless `test.css` is on), so it passed without checking anything. Fixed in `vite.config.ts`; it now also checks every theme sets every colour token.

## [2026-12-21] update | Switchable styles
- Settings > Style: HUD, Brutal, Liquid glass, Cyber, Cartoon, Glass, Minimal (`src/styles/styles.css`, `STYLES` in `src/lib/themes.ts`, `data-style` on `<html>`). CSS only; blur limited to the top bar, dock and main panel, with solid fallbacks. ADR 0007.
- Radii moved to tokens (`rounded-control`, `rounded-panel`, `rounded-chip`, `rounded-bar`); hook classes on buttons, fields, pickers and bars.
- Kit classes now sit in `@layer components`. Before, they were outside any layer and beat Tailwind utilities, so state colours such as a finished exercise's outline and the coloured "Daily quest" label never showed.

## [2026-12-21] fix | Style previews inside another style
- Each style's rules now sit in `@scope ([data-style="…"]) to ([data-style])`, so the mini previews in Settings show their own style, not the page's. HUD has its own block that puts back the default radii, and each theme also sets `--theme-line`/`--theme-line-2` so a preview can restore the theme's own line colours.
- Progress bar tracks use `line-2`, and Brutal keeps the theme's `line-2`, so empty track no longer looks filled in black.

## [2026-12-21] update | Speed on a mid-range phone
- `scripts/perf.mjs` (`npm run perf`, Check workflow input `perf`): start-up, tab switches, opening an exercise, ticking a set, scrolling per style, and idle work while the rest timer runs, on a 4x slower CPU at 393x810, for this build and the live site.
- Fixes: the dot-grid backdrop moved from `background-attachment: fixed` on body (repainted on every scroll frame) to a fixed `body::before` layer; the top bar and dock no longer blur what's behind them unless a glass style is on; the rest timer's seconds have their own context (`useRestLeft`), so the app no longer re-renders 4 times a second while resting; the WebGL check runs once instead of making a context for every exercise opened; the 3D coach draws at up to 1.5x pixel density instead of 1.75x; the streak is memoised.
- Measured (4x slower CPU, main-thread ms): scrolling Today 42 to 30 (HUD), 50 to 34 (Glass), 44 to 25 (Liquid glass); 3 idle seconds with the rest timer on 174 to 102; scrolling an exercise while resting 220 to 154; ticking a set 133 to 104 ms to paint.

## [2026-12-21] fix | Solid top bar and dock
- Without the blur, the 95% see-through bars let text scrolling underneath show through (very visible with the light Chalk row). They are solid again outside the glass styles, which set their own see-through fill and blur.

## [2026-12-22] update | Android APK workflow
- `.github/workflows/apk.yml` builds a personal APK with Capacitor, by hand from the Actions tab. See `offline-and-deploy`.

## [2026-12-22] update | Five more themes, four more styles, feedback
- Themes: Dusk (coral on plum), Lagoon (teal on deep water), Mono (black and white, one red spark), Matcha (light, tea green on cream), Sakura (light, cherry pink on blossom white). The boot script in `index.html` knows each one's background.
- Styles: Clay (puffy, no outlines, squishes when pressed), Paper (ink outlines, misprinted accent shadow, ruled backdrop), Terminal (mono type, dashed frames, `>` prompt and blinking cursor on headings), Pixel (notched 8-bit outlines made of hard shadows, bevels, presses down a pixel).
- Settings shows themes and styles as a two-column grid. A ticked set sends a ring out of its button, progress blocks grow in, and the quest-cleared line sweeps once.
## [2026-12-22] update | A realistic 3D coach
- The figure is now a shaped body (`body.ts`): muscle-shaped arms and legs, chest, shoulders, traps and glutes, hands, a head with jaw, nose and hair, wearing a T-shirt, shorts and trainers. The muscles a lift trains still glow in the theme's colour.
- Movement: minimum-jerk easing for every phase, arms trailing the trunk slightly in lifts where the trunk moves, slow breathing between reps.
- Look: filmic tone mapping, warm key light, rim light in the theme's colour, a floor grid in the theme's colour.
- Speed: matte parts use Lambert shading, only two directional lights, and the resolution steps down when a phone can't keep up. `scripts/perf.mjs` now measures the coach doing reps on a press, with proof it was drawn and moving.

## [2026-12-22] update | Six dark themes, six more styles
- Themes: OLED (true black, neon mint), Phoenix (fire orange and gold on black), Crimson (red on black), Abyss (cyan on deep blue), Electric (violet with a cyan spark), Midnight (hot pink on indigo). Matcha and Sakura are dimmer, so they glare less.
- Styles: Tactile (rubbery controls that squash and spring back), Bento (rounded tiles in alternating shades, pill labels), Neubrutalism (colour-filled cards, chunky outlines, hard shadows), Memphis (80s pattern backdrop, lopsided corners, two-colour shadows, slanted headings), Gen Z chaos (tilted sticker cards, doubled headings, sticker labels), Motion (cards rise in one after another, spring presses, a slow drifting glow).
- All movement is transform and opacity. Motion's glow is a transform on the fixed backdrop layer, so it never repaints.

## [2026-12-22] update | The Android app updates from the live site
- The APK now opens the live site instead of holding a copy, so pushes to `main` show the Update banner in it too. The backup share sheet moved from the workflow into `src/lib/backup.ts`, and a cancelled share no longer counts as a backup.

## [2026-12-23] update | Alternatives for every exercise
- "Can't do this one?" under each 3D demo: at least three stand-ins per exercise with what each does for muscle and fat loss, for today or every week. 74 new movements, each with cues and its own 3D demo. See `alternatives` and ADR 0008.
- Stand-ins log under their own id, so weights, records and suggestions stay apart; sets from either version finish the exercise.
- 3D: arm and leg IK for moves with fixed hands or feet, new equipment, and the leg press plate now lies against the soles instead of cutting through the shins.
- `scripts/screens.mjs` tries every stand-in, checks the list fits in every theme and style, and swaps an exercise with the network cut. `scripts/perf.mjs` times opening the list and picking one.

## [2026-12-23] update | Week screen names what you do
- A swap kept for every week now shows in the Week lists, with what it replaces.
- The day strip names the workout that was done, or picked for today, instead of always the planned one. See `progress-and-xp`.

## [2027-01-01] update | An anatomical coach with the working muscles lit
- All 104 movements now play on a grey anatomical body with the working muscles in red, stronger where they work harder. Their names stand under the demo; tapping one shows it alone and walks the camera round if it is on the far side. Back and hamstring moves open from behind, so the lit muscle is in view.
- 92 movements, the body and the equipment come from an open source set (MIT); 12 were made from its parts. `tools/coach/` packs them into `public/coach/`, and the skin is bent on the graphics card. See `form-demo-3d` and ADR 0009.
- The demos are saved for offline use in the background, in a cache that updates keep. Licences: `public/licenses.txt`, linked from Settings.

## [2027-01-01] update | Demos open faster
- Faizan: smooth, but a few seconds to load. The body, the machine and the graphics card's programs were only fetched and made after the tap, and made again for every exercise.
- Now the day's demos are got ready while Today is idle (`src/lib/warm.ts`), the canvas is kept between openings and the materials are shared. On a 4x slowed processor with a 4G connection the first demo went from 1.8 s to 0.6 s, and the next ones from about 0.7 s to 0.3 s.
