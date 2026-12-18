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

Frontend refactor plan settled 2026-12-18 (analysis-only session — **no code
changed**): audit findings + Option B decision in `docs/decisions.md`
"Frontend state architecture"; flat 12-step plan in `TODO.md`. Next session:
the user says e.g. "start step 1" — do exactly that step.