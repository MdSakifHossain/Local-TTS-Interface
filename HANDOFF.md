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

**Current state (2026-12-17 session):** Step 3 done — `text` field covered by
tests: `audio-library.test.js` (optional text, default null, survives
restart), `routes.test.js` (speak response + stored record + listing carry
`text`; fake service now passes it through), `e2e.test.js` (real pipeline
record carries `text`). 96 tests pass.

**Next step:** TODO.md step 4 (document `text` on the record + speak endpoint
in `backend/README.md`).