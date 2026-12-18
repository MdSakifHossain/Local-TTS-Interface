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

Step 3 of the frontend refactor plan is done: App's `generating` +
`pendingText` collapsed into a single `pending` (`{ text } | null`);
SpeakCard dropped `onSpeakingChange` and calls `onSubmit(spoken)` at submit
start / `onDone()` in `finally`; ChatThread's `pending` prop unchanged.
`docs/frontend.md` updated. `bun test` + frontend build pass. Next: step 4 —
move `notifyMissingBinary`, `notifyMissingModel`, and `LLAMA_CPP_BUILD_URL`
out of `App.tsx` into `lib/readiness.ts` (pure move, no behavior change).
The plan lives in `TODO.md`; the settled decision is `docs/decisions.md`
"Frontend state architecture".