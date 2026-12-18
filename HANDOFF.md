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

Step 1 of the frontend refactor plan is done (voice state moved into
SpeakCard; docs/frontend.md updated). Next: step 2 (poll model status inside
SpeakCard via a new `hooks/use-model-status.ts`). The plan lives in `TODO.md`;
the settled decision is `docs/decisions.md` "Frontend state architecture".
No backend was running this session, so no live smoke test was run — step 1
is a pure state-ownership move with unchanged behavior.