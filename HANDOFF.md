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

Step 10 of the frontend refactor plan is done: error boundary added. New
`ErrorBoundary` class component (`src/components/error-boundary.tsx`) — the
only class in the codebase (React requires a class for `componentDidCatch`);
`getDerivedStateFromError` stores the error, `componentDidCatch` logs the full
stack to the console, fallback is a destructive `Alert` ("Something went
wrong" + data-is-safe note + mono error message + Reload button). Mounted
twice: around the provider tree + `<App />` in `main.tsx` (inside
`ThemeProvider`, sibling of `<Toaster />`) and around `<ChatThread />` inside
`<main>` in `App.tsx` — a chat-only crash degrades to the fallback in the
thread area while header + composer keep working; anything else in the shell
shows the full-page fallback. Verified live with headless Chromium
(`/usr/bin/chromium --headless=new --dump-dom`): normal render OK; temporary
ChatThread throw → fallback + shell intact; temporary App throw → full-page
fallback; both injections reverted. Build + `bun test` (99 pass) pass;
`docs/frontend.md` gained an error-boundary bullet. Environment note: vite
binds to `localhost`/`::1` only (curl to 127.0.0.1 fails); backend was already
running on :3100. Next: **step 11 — optional, ask the user first: JSDoc
typedefs for the `models`/`status`/`records` API shapes** (skip entirely if
the user declines). Plan + settled decisions live in `docs/decisions.md`
"Frontend state architecture".