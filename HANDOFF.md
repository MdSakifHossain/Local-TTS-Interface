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

**In flight:** none in code. `TODO.md` step 2 landed — `SpeakCard`'s
`handleUnavailable` 503 re-check branch now calls `showMissingModelDialog`
(binary-missing branch still `notifyMissingBinary()` toast), and the old
`notifyMissingModel` toast helper is deleted from `readiness.tsx`. Smoke:
backend 503 + fresh-model re-check path verified live (temporarily pointed
tiny-voca at nonexistent paths, confirmed 503 + `available:false` + missing
list, restored config). Next up: `TODO.md` step 3 — docs pass
(`docs/decisions.md` "Toast notifications" #1–#2 + `docs/frontend.md`
readiness section still describe the old toast behavior) + full smoke of all
four delivery paths.