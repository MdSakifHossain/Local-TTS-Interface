# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in `AGENTS.md`
  and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

**Current state (2026-12-13 session):** Step 1 done — `library.js` `save()`
now accepts and stores a `text` field on each record (defaults to `null`).
All 95 tests pass. No callers pass `text` yet (that's step 2).

**Next step:** TODO.md step 2 (thread `text` through the speak path:
`routes.js` → `tts/service.js` → library save).