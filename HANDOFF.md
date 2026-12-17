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

**Current state:** Step 12 done — header has a ghost trash-icon "Clear chat"
button (`App.tsx`) → `ConfirmDialog` (destructive defaults, first real usage
of the component) → `clearAudio()`; on success closes dialog + bumps
`audioKey` so the thread re-fetches empty; on failure `alert(err.message)`.
`bun test` 96 pass, `tsc -b && vite build` clean; the 2 eslint errors in
`App.tsx` (@ts-nocheck, set-state-in-effect) are pre-existing. Not visually
verified in a browser.

**Next step:** TODO.md step 13 — smoke test: live curl for speak-with-text
and clear (happy + error paths).