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

Step 6 of the frontend refactor plan is done: new
`src/hooks/use-chat.tsx` exports `ChatProvider` + `useChat` (same
provider+hook-in-one-file pattern as `use-backend.tsx`, pure-JS/`@ts-nocheck`).
It owns `records`, `loading`, the initial fetch effect (moved out of
ChatThread), derived `count` (`records.length`), and `refresh()` — a
best-effort `listAudio()` re-fetch that never throws and never re-shows the
spinner. Mounted in `main.tsx` inside `BackendProvider` around `<App />`.
ChatThread is now `ChatThread({ pending, onEditPrompt })` — the `refreshKey`
prop, internal fetch effect, and `onCountChange` prop + effect are gone. App
deleted `audioKey`/`recordCount`; the trash button and Ctrl+Shift+D gate on
`count` from context; `onGenerated` and `handleClear` call `chat.refresh()`.
Also fixed a stale comment in `chat-thread.tsx` (downloadAudio said "native
alert" — it's an error toast per the settled toast decision). `docs/frontend.md`
updated. `bun test` (99 pass) + frontend build pass; live smoke (backend
health/audio + vite serving the new module) clean. Next: **step 7 — move
`pending` into ChatProvider** (provider also owns `pending` + setters;
ChatThread drops the prop; SpeakCard calls the context on submit/finally, so
App's `onSubmit`/`onDone` relay and its `pending` state disappear). Plan +
settled decisions live in `docs/decisions.md` "Frontend state architecture".