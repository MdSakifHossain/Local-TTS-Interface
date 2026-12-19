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

Step 8 of the frontend refactor plan is done: added `ComposerProvider` /
`useComposer` (`src/hooks/use-composer.tsx`, mounted in `main.tsx` inside
`ChatProvider`) owning the shared composer draft (`text`, `setText`) and a
`focusToken` counter (`requestFocus()` bumps it). SpeakCard consumes
`text`/`setText` from the context (its `text`/`onTextChange` props are gone;
the `id="speak-text"` went with the hack) and focuses the textarea via a ref +
effect when `focusToken` changes — a prev-token ref guards against stealing
focus on mount (textarea keeps `autoFocus`); caret goes to the end.
ChatThread's "Edit prompt" now calls `setText(record.text)` + `requestFocus()`
(its `onEditPrompt` prop is gone; `ChatThread()` takes no props). App deleted
its `text` state and `handleEditPrompt`. This replaces the
`getElementById("speak-text")` + `setTimeout(0)` hack. `docs/frontend.md`
updated. `bun test` (99 pass) + frontend build pass; live smoke (backend
health + `/api/audio`, vite serving the compiled `use-composer` module and the
`ComposerProvider` mount in `main.tsx`) clean. Next: **step 9 — split
`chat-thread.tsx` (~510 lines): extract the per-record turn (user row + reply
row + both three-dot menus) into a `MessageRow` component, keep the shared
player logic in ChatThread, and move the header prose comment into
`docs/frontend.md`. No behavior change.** Plan + settled decisions live in
`docs/decisions.md` "Frontend state architecture".