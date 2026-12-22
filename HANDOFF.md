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

**In flight:** none in code. Next up: `TODO.md` steps 1–3 — missing-model
readiness **toast → dialog** (`showMissingModelDialog` via `showContent()`
from `lib/dialog-manager.tsx`); step 1 = helper + App.tsx selection site,
step 2 = SpeakCard 503 site + drop the old toast helper, step 3 = docs +
full smoke. Missing-binary and all other toasts stay unchanged.
`docs/decisions.md` "Toast notifications" #1–#2 still describe the old
toast behavior until step 3 lands. Also note: `.agents/` + `skills-lock.json` are now
gitignored (local agent state); the repo is ready to push to a remote —
no remote configured yet.