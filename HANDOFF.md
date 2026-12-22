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

**In flight:** none in code. `TODO.md` step 1 landed — `showMissingModelDialog(model)`
in `readiness.tsx` (via `showContent()`, download command through the
`command` prop) and `App.tsx` selection switched to it; `ContentDialog`
now renders `command` **alongside** `children` (was `children ?? command`,
which would have dropped the command). Old `notifyMissingModel` toast kept
for `SpeakCard` until step 2. Next up: `TODO.md` step 2 (SpeakCard 503 →
dialog, drop the toast helper), then step 3 (docs + full smoke).
Missing-binary and all other toasts stay unchanged.
`docs/decisions.md` "Toast notifications" #1–#2 still describe the old
toast behavior until step 3 lands. Also note: `.agents/` + `skills-lock.json` are now
gitignored (local agent state); the repo is ready to push to a remote —
no remote configured yet.