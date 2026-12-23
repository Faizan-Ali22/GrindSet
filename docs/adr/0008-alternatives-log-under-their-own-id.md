# 0008: Alternatives log under their own id

- Status: accepted
- Date: 2026-12-23

## Context

Every exercise needs something to do instead when the machine is taken or the movement isn't possible. The stand-in is lifted with a different weight, so mixing its sets with the original's would break the suggestions, records and history of both. Faizan already has logs that must keep working.

## Decision

- The plan stays as written. A swap fills the plan exercise's place in the day (the slot) and keeps its number of sets and rest.
- The stand-in's sets are saved under `<slot id>__<move key>`, next to the original's. History and records go by the move key, so the same stand-in on two days shares its history, as the plan's own lifts do.
- Sets from any version count toward finishing the slot, so changing machine halfway keeps the sets already done.
- The choice is saved in two optional places: `session.swaps` for the day and `settings.swaps` for every week. The data version stays 1: older data has neither and reads as before.

## Consequences

- An older copy of the app reading newer data keeps the sets and ignores what it doesn't know.
- Move keys can never be renamed, like exercise ids.
