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

Step 2 of the frontend refactor plan is done: `hooks/use-model-status.ts`
polls `getModelStatus` every 2 s inside SpeakCard; App's `status` state,
poll effect, and `status` prop are gone (`docs/frontend.md` updated). Next:
step 3 — collapse `generating` + `pendingText` into a single `pending`
(`{ text } | null`) in App; SpeakCard drops `onSpeakingChange` and calls
`onSubmit(text)` / `onDone()` instead. The plan lives in `TODO.md`; the
settled decision is `docs/decisions.md` "Frontend state architecture".
Smoke test ran with backend + vite dev server up (status endpoint + module
serving verified); no browser-level check.