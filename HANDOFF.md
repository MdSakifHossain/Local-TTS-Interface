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

**Current state:** Step 10 done — `ChatThread` is wired into `App.tsx` as the
only `main` content (`pending` from App's `generating` + a `pendingText`
snapshot captured at submit time; `refreshKey` = `audioKey` counter bumped in
`onGenerated`). `AudioPanel`, `LibrarySheet`, and `audio-record-row.tsx`
deleted; command-preview wiring (`buildPreviewCommand` usage, `previewCommand`
prop) removed — the helper still lives in `command-block.tsx`, unused until
step 11 feeds it `record.command`. Busy/queue polling, readiness `alert()`
flows, and the backend-unreachable Alert are kept. `docs/frontend.md` updated
to match (removed-component bullets deleted, chat-thread bullet marked wired).
Not visually verified in a browser — typecheck + `vite build` clean,
`bun test` 96 pass.

**Next step:** TODO.md step 11 — three-dot menu (DropdownMenu) on each reply
→ "Show command" → dialog rendering `CommandBlock` with `record.command`.
DropdownMenu may need installing via shadcn first (check `src/components/ui/`).