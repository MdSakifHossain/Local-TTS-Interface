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

**Current state (2026-12-13 session):** Step 2 done — `tts/service.js`
`speak()` now passes `text` through to `audioLibrary.save()`, so every new
record carries the spoken text (`text` field, defaults `null` for old
records). `routes.js` already forwarded `text` to the service; no changes
needed there. All 95 tests pass. Live smoke test deferred to step 13.

**Next step:** TODO.md step 3 (tests for the `text` field:
`audio-library.test.js`, `routes.test.js`, `e2e.test.js`).