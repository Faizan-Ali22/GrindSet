# GrindSet

A private, offline workout app for a 5-day split (Push, Pull, Legs, Upper, Lower, then two rest days). Push falls on Monday unless you pick another weekday in Settings.

- **3D form coach** for every exercise and alternative, with the working muscles lit in red, moving on the plan's tempo (3 seconds down), with front, side, back and top views.
- **Set logger** that remembers last time and suggests the next step: add 2.5 kg once every set hits the top of the range, otherwise one more rep.
- **Alternatives** for every exercise when a machine is taken or a movement isn't possible: at least three each, with what each one does for muscle and fat loss, its own 3D demo, and its own weights and records. Use one today or every week.
- **Rest timer** that starts when you tick a set, with the plan's rest for that exercise.
- **XP, levels and a daily quest**: 10 XP a set, a bonus for clearing the day and for new records, and a streak that rest days don't break.
- **Body weight** log with a 4-week trend.
- Works offline and installs to the home screen. Data stays on your phone; back it up from Settings.

## Run it

```
npm ci
npm run dev
```

`npm test` runs the tests, `npm run build` makes the production build, and `npm run preview` serves it at http://localhost:4173/GrindSet/ (offline mode works there too).

## Deploy

Every push to `main` builds and publishes to GitHub Pages through `.github/workflows/deploy.yml`. In the repository's Settings, Pages, the source must be "GitHub Actions".

See `CLAUDE.md` and `wiki/index.md` for how the code fits together.
