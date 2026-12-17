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

**Current state:** Step 7 done — created `frontend/src/components/chat-thread.tsx`
(`ChatThread({ refreshKey })`, documented in `docs/frontend.md`). Fetches
`GET /api/audio` itself, re-fetches on `refreshKey` change, reverses
newest-first → oldest-first. Per record: `MessageScrollerItem`
(`messageId`, `scrollAnchor`) wrapping a `MessageGroup` with a user
`Message align="end"` (Bubble text + footer meta `modelId · voice · time`;
records without `text` skip the user row — audio-only) and a placeholder
reply `Message align="start"` (muted Bubble). `MessageScrollerProvider
autoScroll` + `MessageScrollerButton`. Loading → centered `Spinner`, empty →
`Empty`. Follows `rules/chat.md`. **Not wired into `App.tsx` yet — that's
step 10.** `messageId`/`scrollAnchor` props verified against
`@shadcn/react` type defs. tsc clean, `vite build` OK, `bun test` 96 pass.

**Next step:** TODO.md step 8 — reply bubble holds a compact audio player;
one shared `useAudioPlayer` controller (pattern from old `library-sheet.tsx`:
hook owns the audio element, `playingId` synced via onPlay/onPause/onEnded/
onError, active record tracked in a ref + state) so only one clip plays at a
time. Put the controller in `ChatThread` and replace the placeholder Bubble
content with the compact `AudioPlayer` from `audio-record-row.tsx`
(play/seek/remaining-time/rate pill; inactive rows load via `onTogglePlay`).