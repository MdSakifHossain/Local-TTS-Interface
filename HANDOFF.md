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

Step 7 of the frontend refactor plan is done: `pending` moved from App into
`ChatProvider` (`src/hooks/use-chat.tsx`) — the provider now also owns
`pending` (`{ text } | null`), `setPending`, and `clearPending`. ChatThread
consumes `pending` from context (the `pending` prop is gone; signature is
`ChatThread({ onEditPrompt })`). SpeakCard calls `setPending({ text: spoken })`
at submit start and `clearPending()` in `finally` via `useChat()` — its
`onSubmit`/`onDone` props are gone. App deleted its `pending` state and the
`onSubmit`/`onDone` relay. `docs/frontend.md` updated. `bun test` (99 pass) +
frontend build pass; live smoke (backend health + `/api/audio`, vite serving
the updated `use-chat` module) clean. Next: **step 8 — add a small composer
context (`useComposer`: `text`, `setText`, focus token)** replacing the
`getElementById("speak-text")` + `setTimeout(0)` hack. Plan + settled
decisions live in `docs/decisions.md` "Frontend state architecture".