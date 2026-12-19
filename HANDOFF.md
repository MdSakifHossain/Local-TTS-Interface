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

TODO.md is fully done (Steps 1–2, reusable `CommandDialog` wired into
`ChatThread`). One pre-existing finding from the Step 2 smoke test, not yet
addressed: at narrow viewports (<~420 px) the reply/user three-dot menu
triggers sit at `left-full` of the `w-72` audio pill and get clipped by the
layout's `overflow-hidden` (at 375 px the trigger starts at x=368, viewport
is 375) — hover-reachability on mobile is marginal; keyboard focus works.
Out of scope for Step 2; flag to the user before fixing.