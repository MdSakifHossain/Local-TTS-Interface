# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in
  `AGENTS.md` and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Current state

Docs restructured 2026-12-07: AGENTS.md is now an index; constraints,
decisions, commands, environment facts, Kokoro specifics, and frontend
conventions live in `docs/`. Backend + frontend v1 were feature-complete and
verified before that (live e2e smoke test passed, API v0.3.0). Audio records
now carry a derived `title` (see decisions #8); 65 tests passing. Not yet
smoke-tested live against a real running model. Nothing in flight.

## Next step

None — pick up from `TODO.md`.
