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

Step 9 of the frontend refactor plan is done: split `chat-thread.tsx`
(~503 → ~160 lines). The per-record turn (user row + reply row + both
three-dot menus) moved into a new `MessageRow` component
(`src/components/message-row.tsx`), which takes `record`, the shared
`player`, an `active` flag, and `onTogglePlay` / `onShowCommand` callbacks,
and consumes `useComposer` for "Edit prompt". It also owns `IDLE_PLAYER`
and the `downloadAudio` helper. ChatThread keeps the shared player logic
(`useAudioPlayer`, `activeId` + ref, `togglePlay`, stop-when-disappeared
effect), the shared "Show command" dialog, the loading/empty states, and the
pending placeholder turn; it no longer uses `useComposer`. The 20-line header
prose comment was verified as already covered by `docs/frontend.md` (chat
thread + pending-generation bullets) and replaced with a short pointer
comment; the chat-thread bullet in `docs/frontend.md` now describes the
split. Pre-existing eslint complaints (`@ts-nocheck` ban, unused
`playingId`, set-state-in-effect) are unchanged — not introduced here.
`bun test` (99 pass) + frontend build pass; live smoke (backend health +
`/api/audio`, vite serving the `message-row` module and `chat-thread`
referencing it) clean. Next: **step 10 — add an error boundary** wrapping
ChatThread (and consider the App shell) with a friendly fallback. Plan +
settled decisions live in `docs/decisions.md` "Frontend state architecture".