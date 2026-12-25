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

## Voice cloning — step 1 done (storage module), start at step 2

`backend/src/voices/library.js` + `backend/tests/voice-library.test.js` exist
and pass (mirrors `audio/library.js`: `add/list/get/pathOf/remove`,
`index.json` sidecar, random ids, sanitized filenames). Small design choices
made here that the later steps must respect:

- `add` itself enforces **wav/mp3 only** (400 on any other content type) —
  step 3's routes should still validate before calling `add`.
- Duplicate-name check is **exact, case-sensitive**; a name freed by `remove`
  can be reused. 409 ApiError on duplicates.
- Records carry `url: /api/voices/<id>/file` — that's the preview endpoint
  shape step 3/6 will implement.

Next: TODO step 2 (config: top-level `voicesDir` + per-model `voiceCloning`).
Frontend UX details (steps 5–6) still need discussing with the user before
implementation, per the planning session.