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

## In flight: imperative dialog manager (planned 2026-12-19, steps 1–14 done)

All code + docs done: manager built, all call sites migrated, `<DialogManager />`
mounted in `main.tsx` next to `<Toaster />` (steps 1–8); regression check
green (steps 9–10: `bun test` 100 pass, frontend build green); decision
settled in `docs/decisions.md` "Imperative dialog manager" (step 11);
`docs/frontend.md` fully updated (steps 12–13); step 14 live smoke green —
both `scratch/smoke/command-dialog-smoke.mjs` and `clear-chat-smoke.mjs`
pass end-to-end against the dev stack (backend :3100 + vite :5173 with one
seeded record; the clear-chat smoke wipes the record on its success path,
so run it last). Settled design lives in `docs/decisions.md`, not here.

**Next step:** TODO step 15 — review diff, commit anything outstanding,
reduce `HANDOFF.md` to just its header; then step 16 (clean tree).