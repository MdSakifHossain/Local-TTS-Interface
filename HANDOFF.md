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

**Current state:** Step 8 done — `chat-thread.tsx` reply rows now hold the
compact `AudioPlayer` (play/seek/remaining-time/rate pill) inside the muted
`Bubble`, driven by one shared `useAudioPlayer` controller in `ChatThread`
(same pattern as the old `library-sheet.tsx`: `activeId` state + ref,
`playingId` synced via onPlay/onPause/onEnded/onError, `togglePlay` — new src
auto-plays, active record toggles; effect pauses when the active record
disappears from a re-fetch). `shortcuts={false}` on the player (shared
controller would make per-row keyboard shortcuts fight). **Still not wired
into `App.tsx` — that's step 10.** `library-sheet.tsx`/`audio-record-row.tsx`
untouched (they go away with step 10). tsc clean, `vite build` OK,
`bun test` 96 pass.

**Next step:** TODO.md step 9 — pending "Synthesizing…" placeholder reply
bubble while generating (no streaming — reply pops in on completion).
`ChatThread` currently renders every record as a full turn; step 9 needs a
way to show a pending reply row during generation (likely a prop from `App`
later, or internal state once wired in step 10).