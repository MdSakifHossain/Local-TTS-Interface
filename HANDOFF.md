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

Readiness-checks **Steps 1 + 2 (backend) are done** — Step 1: availability
module + per-model `available`/`missing`/`downloadCommand` in `/api/models`,
`llamaTts: {path, exists}` in `/api/health`, startup warning. Step 2:
`speak` pre-flight — `createTtsService` now takes an optional `config`; when
present, `speak` checks the binary + model files before spawning and throws a
descriptive **503** (missing paths + `downloadCommand` + config-path hint)
instead of an opaque 502. Voice validation still runs first (400). No-config
callers skip the pre-flight (tests rely on this). 95 tests pass; live curl
smoke verified both the 503 and the happy path. Next step:
**Step 3 — frontend `alert()`** (see `TODO.md`; decisions in
`docs/decisions.md` "Readiness checks" — don't re-litigate).

One tiny unknown, confirm with the user at Step 3 (don't block earlier steps):
the exact page URL the binary-missing `alert()` should point to (default guess:
llama.cpp build docs).