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

**Current state:** Step 5 done — chat primitives installed via
`bunx --bun shadcn@latest add message bubble message-scroller` in `frontend/`
(creates `src/components/ui/{message,bubble,message-scroller}.tsx`; adds
dependency `@shadcn/react`; `button.tsx` skipped as identical). Imports are
consistent with existing registry files (`cn` from the `cn` package, which
`src/lib/utils.ts` re-exports). tsc clean, `bun test` 96 pass.

**Next step:** TODO.md step 6 — review the added registry files, fix any
hardcoded import paths (shadcn skill workflow). Note: the three new files
already use the project's `cn` import style; the review should still read them
in full (composition, missing sub-components, icon library).