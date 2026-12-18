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

Step 5 of the frontend refactor plan is done: new
`src/hooks/use-backend.tsx` exports `BackendProvider` + `useBackend`
(provider + hook in one file, pure-JS/`@ts-nocheck` per convention). It owns
`health`, `models`, `selectedId`+setter, `backendError`, `refresh()`, and the
derived `selected`. **`refresh()` resolves with the fresh `{ health, models }`
or `null` when the backend is unreachable — it never throws** (same contract
the old App-level refresh had), so `App.handleUnavailable` branches on the
result instead of catching. Mounted in `main.tsx` around `<App />` inside
`ThemeProvider`. `App.tsx` now pulls all backend state from `useBackend()`;
the availability toast effect + 503 handler stay in App but read `selected` /
`refresh` from context. `docs/frontend.md` updated. `bun test` (99 pass) +
frontend build pass; live smoke (backend health/models + vite serving the new
module) clean. Next: **step 6 — add `ChatProvider` + `useChat`** owning audio
records (see `TODO.md`); plan + settled decisions live in `docs/decisions.md`
"Frontend state architecture". Note: step 6 moves ChatThread's fetch + count
into the provider and deletes App's `audioKey`/`recordCount`; `pending` stays
in App until step 7.