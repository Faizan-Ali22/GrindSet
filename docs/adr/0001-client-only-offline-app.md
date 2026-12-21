# 0001: A client-only app that keeps data on the phone and works offline

- Status: accepted
- Date: 2026-12-21

## Context

GrindSet is used in the gym, often with a weak signal. Workout logs and body weight are personal, and the repository is public. SpendWise already proved a setup that works for this: a static site on GitHub Pages, a service worker that keeps every file for offline use, and data in `localStorage`.

## Decision

- No server and no account. All data lives in one `AppData` object under the `grindset:v1` key (`src/lib/storage.ts`), checked by `src/lib/io.ts` every time it's read.
- `sw/sw.js`, built by the plugin in `vite.config.ts`, keeps every built file so the app opens and runs with no connection, the 3D demos included.
- Backups are plain JSON files you save and load yourself (Settings).

## Consequences

- Clearing the browser's site data deletes the log, so the Settings screen asks for a backup now and then.
- Moving to a new phone is a backup file, not a sign-in.
- Nothing ever leaves the device, so there's nothing to secure on a server.
