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

**Current state:** Step 9 done — `ChatThread` gained a `pending` prop
(`null` or `{ text }`). When set, a placeholder turn renders at the bottom of
the thread: user text bubble (`align="end"`, no footer — the real record's
footer arrives with the record) + muted reply bubble with a shimmering
"Synthesizing…" stub (`shimmer` utility from `shadcn/tailwind.css`, per the
chat rules; no custom keyframes). Empty-state guard is now
`records.length === 0 && !pending`. Not visually verified in a browser —
`ChatThread` still isn't wired into `App.tsx` (step 10 does that and passes
`pending` from App's `generating` + `text` state); typecheck + `vite build`
clean, shimmer confirmed in built CSS, `bun test` 96 pass.

**Next step:** TODO.md step 10 — wire the thread into `App.tsx`; remove
`AudioPanel` and `LibrarySheet`; drop command-preview props/wiring. Keep
busy/queue polling, readiness `alert()` flows, backend-unreachable Alert.