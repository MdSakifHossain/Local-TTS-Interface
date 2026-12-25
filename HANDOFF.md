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

## Voice cloning — steps 1–2 done, start at step 3 (routes)

Step 2 (config) is done and live-smoke-tested: `voicesDir` (default
`"voices"`, `~`-expanded like `audioDir`) and per-model `voiceCloning`
(boolean, default false, non-boolean rejected) are in `config.js`;
`modelView` exposes `voiceCloning` (`?? false`); `models.json` already has
`"voiceCloning": true` on both chatterbox and both ZONOS3 entries, so step
4's speak integration and step 7's smoke test can rely on it.

Carried over from step 1 (`backend/src/voices/library.js`) — step 3 must
respect:

- `add` itself enforces **wav/mp3 only** (throws 400 ApiError on any other
  content type) — routes should still validate before calling `add`.
- Duplicate-name check is **exact, case-sensitive**; a name freed by
  `remove` can be reused. Duplicates → 409 ApiError.
- Records carry `url: /api/voices/<id>/file` — that's the preview endpoint
  shape step 3 implements (step 6's play button uses it).
- `createVoiceLibrary({ dir })` — wire it into `index.js` next to the audio
  library; the dir comes from `config.voicesDir` (join with backend root,
  same as `audioDir`).

Frontend UX details (steps 5–6) still need discussing with the user before
implementation, per the planning session.