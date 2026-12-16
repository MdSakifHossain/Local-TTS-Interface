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

## Current state

Readiness-checks **Step 1 (backend: detect + report) is done** — availability
module (`backend/src/models/availability.js`), per-model `available` /
`missing` / `downloadCommand` in `/api/models`, `llamaTts: {path, exists}` in
`/api/health`, startup warning log, optional `downloadCommand` config field
(filled for all 11 models in `models.json`). 88 tests pass. Next step:
**Step 2 — backend: speak pre-flight** (see `TODO.md`; decisions in
`docs/decisions.md` "Readiness checks" — don't re-litigate).

One tiny unknown, confirm with the user at Step 3 (don't block earlier steps):
the exact page URL the binary-missing `alert()` should point to (default guess:
llama.cpp build docs).