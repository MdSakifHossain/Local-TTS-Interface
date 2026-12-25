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

## Voice cloning — steps 1–3 done, start at step 4 (speak integration)

Step 3 (routes) is done, tested, and live-smoke-tested: `GET /api/voices`,
`POST /api/voices` (multipart `name` + `file`; wav/mp3 only with MIME
alias normalization — Bun sniffed types included; 25 MB cap → 413;
duplicate name → 409), `GET /api/voices/:id/file`, `DELETE /api/voices/:id`.
Wired into `index.js` via `createVoiceLibrary({ dir: join(..., config.voicesDir) })`;
`backend/voices/` is now git-ignored. `backend/README.md` documents the
endpoints.

For step 4, note: records carry `url: /api/voices/<id>/file`; the library
is `backend/src/voices/library.js` (`get`/`pathOf` throw 404 ApiError for
unknown ids). `models.json` already has `"voiceCloning": true` on both
chatterbox and both ZONOS3 entries.

Frontend UX details (steps 5–6) still need discussing with the user before
implementation, per the planning session.