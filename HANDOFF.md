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

Step 4 of the frontend refactor plan is done: `notifyMissingBinary`,
`notifyMissingModel`, and `LLAMA_CPP_BUILD_URL` moved out of `App.tsx` into
the new `src/lib/readiness.tsx` (`.tsx` not `.ts` — the toasts return JSX);
App imports them, no behavior change. `docs/frontend.md` updated. `bun test`
+ frontend build pass. Next: step 5 — add `BackendProvider` + `useBackend`
context (see `TODO.md`); the plan and settled decisions live in
`docs/decisions.md` "Frontend state architecture".