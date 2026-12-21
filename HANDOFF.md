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

## In flight: imperative dialog manager (planned 2026-12-19, steps 1–13 done)

All code + docs done: manager built, all call sites migrated, `<DialogManager />`
mounted in `main.tsx` next to `<Toaster />` (steps 1–8); regression check
green (steps 9–10: `bun test` 100 pass, frontend build green); decision
settled in `docs/decisions.md` "Imperative dialog manager" (step 11);
`docs/frontend.md` fully updated (steps 12–13: dialog-manager entry plus
ContentDialog / ConfirmDialog / read-only-command-display / ChatThread /
MessageRow entries now describe the imperative flow — the ClearChat entry
was already current). Settled design lives in `docs/decisions.md`, not here.

**Next step:** TODO step 14 — live smoke of both dialogs through both call
sites: command dialog (open/close via the reply menu) and clear-chat confirm
(+ cancel + Ctrl+Shift+D shortcut). Scripts already exist in `scratch/smoke/`:
`command-dialog-smoke.mjs` (menu opens dialog with title + command,
Esc/X/backdrop dismiss, console clean) and `clear-chat-smoke.mjs` (shortcut
opens dialog, Esc/Cancel cancels, aborted-DELETE error path shows error
toast, success path wipes the seeded record + success toast + button hides).
Both need the backend on :3100 + vite on :5173 and one seeded record in
`backend/audio/index.json` — **gotcha: the backend loads the index into
memory at startup, so seed before `bun run dev` or restart it after
seeding** (`scratch/smoke/seed-record.mjs` seeds a record with a command).