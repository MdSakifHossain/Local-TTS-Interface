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

## Current state

**Phase C1 done — the frontend matches the one-shot backend.** `startModel` /
`stopModel` are gone from `lib/api.ts` (now `getModelStatus`); model cards are
plain selectors (click/keyboard, selected ring, first model default) in a
responsive grid; a single SpeakCard handles the selected model with one
"Generate" action, a `StatusDot` (`generating`/`idle`) in its title, and a
queue hint while the request waits behind another model. The 409 error branch
is gone. `docs/frontend.md` + `docs/decisions.md` #5 updated to match.
`bun test`: 73 pass; `tsc --noEmit` + `vite build` clean; eslint unchanged
(17 pre-existing errors, all `@ts-nocheck` / `set-state-in-effect` patterns
that predate this work). Verified with a headless-Chromium render (6 cards,
default selection, no console errors) and a live `/speak` 201 — test record
deleted afterwards. Backend and dev servers stopped, ports 3100/5199 free.

## Next step

None scheduled. The per-model testing pass was dropped — the plan going forward
is small UI fixes now, then gradual polish of backend + frontend. Locked
decisions are in `docs/decisions.md` — do not re-litigate.