# 0005: UI rules for a phone held between sets

- Status: accepted
- Date: 2026-12-21

## Context

GrindSet is used on an Android phone (about 393 × 810), often with sweaty hands and a few seconds between sets. SpendWise's December review found small buttons and faint text were the biggest problems there.

## Decision

Every screen follows `wiki/pages/ui-rules.md`: tap targets at least 44 px (set checks are 48 px), text at least 12 px (the dock's 11 px labels are the one exception), one tap to log a set as suggested, the rest timer always visible while it runs, and the phone's back button closes an open exercise.

## Consequences

- The set logger is taller than a spreadsheet would be, which is the point.
- A reviewer can check a new screen against one list.
