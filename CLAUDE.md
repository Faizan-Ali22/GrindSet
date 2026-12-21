# Grindset

A workout, weight-loss and fat-loss app. There is no app code yet: this repository so far holds only the Claude Code setup and the wiki. Start with `wiki/index.md` for how it fits together once pages exist.

Planned stack (not decided yet, confirm before building): a client-side web app on the same base as SpendWise, Vite, React, TypeScript, Tailwind CSS and Framer Motion, deployed to GitHub Pages.

## Commands

No build, test or wiki-check commands exist yet. Add them here as soon as they do (dev server, tests, build, wiki check).

## Rules

- This repository is public. Never commit personal body, health or workout data (weight, measurements, progress photos, logs), backups or secrets, in code, tests, fixtures or the wiki.
- Do not add "Co-Authored-By: Claude" or any other Claude attribution to commits, pushes or pull requests.
- Work on a branch and open a pull request; don't push to `main`.

## Workflow Routing

- **Context & Memory (`wiki/`):** Read `wiki/index.md` before major refactors, new features, or recurring bug fixes. After fixing a non-trivial bug or changing architecture, update the relevant page in `wiki/pages/` and append to `wiki/log.md`.
- **Deep Engineering & Hard Bugs (`pstack`):** Use `pstack` playbooks and verification loops for complex debugging, performance work, and multi-file features.
- **Focused Coding Workflows (`mattpocock-skills`):** Use for TDD, specs, planning, and structured refactoring.
- **Review, QA & Shipping (`gstack`):** Use for pre-merge code review, QA checks, and shipping branches.
- **Guardrail:** Never alter application logic without stating the plan first when a change touches core systems.

Core systems here: none yet. When the app is built, list its core files on this line (most likely the data model, local storage, and the workout, calorie and progress calculations).

Entry points, so each job has one owner:

| Job | Use |
|---|---|
| Hard bug, perf, multi-file feature | `/pstack:poteto-mode` |
| TDD | `/mattpocock-skills:tdd` (not `/pstack:tdd`) |
| Spec, tickets, planning | `/mattpocock-skills:to-spec`, `/mattpocock-skills:to-tickets`, `/mattpocock-skills:grill-with-docs` |
| Structured refactor | `/mattpocock-skills:improve-codebase-architecture` |
| Code review before merge | gstack `/review` (not `/mattpocock-skills:code-review`) |
| QA and shipping a branch | gstack `/qa`, then `/gstack-ship` |
| Wiki | `/wiki-ingest`, `/wiki-query`, `/wiki-lint` |

pstack and mattpocock-skills both ship `tdd` and `teach`. Claude Code keeps them apart by plugin prefix, so nothing is installed twice; use the mattpocock version for TDD as above.

gstack's slash commands are compiled per computer into `~/.claude/skills/gstack`. `.claude/hooks/install-gstack.sh` runs when a Claude Code session starts: if gstack isn't installed, it clones and builds it in the background (log in `~/.claude/skills/.gstack-install.log`), and otherwise does nothing. Restart Claude Code once it finishes. If it fails, run `/gstack:gstack-setup`.

## Wiki

Follows Karpathy's LLM wiki pattern. This section is its schema.

- `wiki/raw/`: immutable source docs (specs, external docs, bug reports, notes). Add files, never edit them.
- `wiki/pages/`: LLM-maintained, cross-linked pages with frontmatter (`title`, `category`, `summary`, `sources`, `related`, `updated`). Categories: architecture, systems, key-files, known-bugs, decisions.
- `wiki/index.md`: catalog of every page by category, one line each. Read it first.
- `wiki/log.md`: append-only, `## [YYYY-MM-DD] action | title`, newest at the bottom.
- The code is the source of truth. When a page and the code disagree, trust the code and fix the page.
- Tools that scan files: none are set up yet. When Tailwind or any other tool that scans the repository is added, limit it to the app's source folder or exclude `wiki/`, `.claude/` and `CLAUDE.md`, so the wiki's markdown never ends up in the build. With Tailwind CSS 4 that means `@import "tailwindcss" source("../src");` in the main CSS file (as SpendWise does), or `@source not` lines for those paths.
