---
title: Known bugs and limits
category: known-bugs
summary: Limits to know before relying on or changing GrindSet. Add a line when you find something you won't fix right away; remove it once fixed.
sources:
  - code on branch feat/app-v1 (2026-12-21)
related:
  - architecture-overview
  - form-demo-3d
updated: 2026-12-21
---

# Known bugs and limits

- Data lives only in this browser on this phone. Clearing site data deletes it; use Backup in Settings.
- One workout per calendar day: picking another day's workout on the same date moves the day, and sets already ticked for exercises not in the new day stay saved but stop counting toward clearing it.
- The 3D figure is a guide to the movement, not a form check: joint angles are approximate, and one-arm demos show the right side only.
- iPhone Safari doesn't support vibration, so the rest timer can only beep there.
