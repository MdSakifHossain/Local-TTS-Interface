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

**Current state:** Step 4 done — `backend/README.md` documents the `text`
field on audio records (speak endpoint row + record description paragraph).
Also fixed stale test counts (88 → 96, matching step 3's new tests).

**Next step:** TODO.md step 5 (install shadcn chat primitives in `frontend/`:
`bunx --bun shadcn@latest add message bubble message-scroller`). Use the
shadcn skill; never hand-edit registry files.