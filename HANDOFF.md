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

**In flight:** none in code. Next up: `TODO.md` step 1 — replace the
missing-model readiness **toast** with an imperative **dialog**
(`showContent()` via `lib/dialog-manager.tsx`); missing-binary and all
other toasts stay unchanged. User decided this 2026-12-19 session;
`docs/decisions.md` "Toast notifications" #1–#2 still describe the old
toast behavior until step 1 lands (then update them + `docs/frontend.md`
in the same session). Also note: `.agents/` + `skills-lock.json` are now
gitignored (local agent state); the repo is ready to push to a remote —
no remote configured yet.