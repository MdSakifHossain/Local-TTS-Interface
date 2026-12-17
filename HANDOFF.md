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

**Current state:** Step 11 done — replies in `ChatThread` with a stored
`record.command` get a three-dot `DropdownMenu` (ghost icon button inside the
reply `BubbleContent`, next to the audio player); "Show command" opens one
shared `Dialog` (state: `commandRecord` in `ChatThread`) rendering
`CommandBlock` with `record.command`. Records without a command (older
entries) render no menu. Installed `dropdown-menu` + `dialog` shadcn
primitives (Base UI, `render` prop — not `asChild`). `bun test` 96 pass,
`tsc -b && vite build` clean; the 3 eslint errors in `chat-thread.tsx`
(@ts-nocheck, unused `playingId`, set-state-in-effect) are pre-existing.
Not visually verified in a browser.

**Next step:** TODO.md step 12 — "Clear chat" button (header) → `ConfirmDialog`
→ `clearAudio()` → refresh thread.