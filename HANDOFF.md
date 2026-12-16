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

Readiness-checks feature is **planned, not implemented**. All user decisions
are recorded in `docs/decisions.md` ("Readiness checks — missing
binary/model files"); the atomic step plan (one step per session) is in
`TODO.md`. Start with **Step 1 — backend: detect + report**.

One tiny unknown, confirm with the user at Step 3 (don't block earlier steps):
the exact page URL the binary-missing `alert()` should point to (default guess:
llama.cpp build docs).