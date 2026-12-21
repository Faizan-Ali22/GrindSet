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
