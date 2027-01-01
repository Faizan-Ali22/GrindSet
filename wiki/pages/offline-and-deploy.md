---
title: Offline and deploy
category: systems
summary: How GrindSet is built, checked, deployed to GitHub Pages and kept working offline by its service worker.
sources:
  - code on branch feat/app-v1 (2026-12-21)
  - docs/adr/0001-client-only-offline-app.md
related:
  - architecture-overview
updated: 2027-01-01
---

# Offline and deploy

- **Pull requests**: `.github/workflows/check.yml` runs the tests and the build, and a second job takes phone-sized screenshots of every screen and every 3D demo with Playwright (`scripts/screens.mjs`), failing on any page error. The pictures are the run's three "screens" downloads (the plan, the alternatives, and every theme and style, taken side by side; set `SCREENS_PART` to take one).
- **Wiki**: `.github/workflows/wiki.yml` runs `npm run check:wiki` on pull requests and pushes to `main`.
- **Deploy**: `.github/workflows/deploy.yml` builds with `BASE_PATH=/GrindSet/` on every push to `main` and publishes `dist/` to GitHub Pages. The repository's Pages source must be "GitHub Actions" (Settings, Pages).
- **Offline**: the `serviceWorker` plugin in `vite.config.ts` writes `dist/sw.js` from `sw/sw.js` with the list of every built file, the three.js chunk and the `.woff2` fonts included (the `.woff` fallbacks are left out). Pages are network first with a 4 second timeout; hashed files are cache first.
- **3D demos offline**: the files in `public/coach/` (6.3 MB) are not part of that list. Four seconds after the app opens, `src/lib/update.ts` asks the worker to save them, three at a time, in a cache of their own (`grindset-coach`) that new versions keep; it carries on next time if the connection drops, and removes files no longer used. With the phone's data saver on it doesn't ask, and each demo is saved when first opened.
- **Updates**: `src/lib/update.ts` registers the worker, checks for a new version whenever the app comes back to the front, and shows an Update banner once one has downloaded. Tapping it tells the waiting worker to take over and reloads. Without a tap, the new version takes over once every GrindSet window is closed.
- **Android APK**: `.github/workflows/apk.yml`, run by hand from the Actions tab, builds a Capacitor Android app for personal use (a debug APK, not for the Play Store) that opens the live site. A push to `main` therefore reaches it through the same Update banner, and it works offline through the same service worker after the first start with internet. Its saved data belongs to the app, separate from Chrome's. The Android project is made during the run and is not in the repo. A WebView can't save downloads, so `src/lib/backup.ts` opens Android's share sheet there. The `APK_KEY` secret (a base64 keystore) keeps the signature the same, so a new APK installs over the old one. The Capacitor config must stay JSON: its CLI can't read a `.ts` config with TypeScript 7.
- **Pages setting**: the first deploy failed at configure-pages until the repository's Pages source was set to GitHub Actions (done 2026-12-21).
- **Local**: `npm run dev` for development, or `npm run build && npm run preview` to try the offline build at `http://localhost:4173/GrindSet/`.
