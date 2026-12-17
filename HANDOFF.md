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

**Current state:** Step 13 done — live curl smoke test passed against a real
backend run (real Kokoro generation): speak-with-text happy path (201, record
carries `text`, truncated `title`, `command`), error paths (empty/non-string
text 400, bad JSON 400, unknown model 404, unknown voice 400), WAV streaming
(200, valid RIFF), `GET /api/audio` newest-first with `text`, clear via
`DELETE /api/audio` (`{ok:true}`, library + WAV files gone), per-record
`DELETE /api/audio/:id` unknown-id 404. `bun test` 96 pass. The library was
cleared as part of the test; the two pre-existing test records are backed up
in `scratch/audio-backup/` (git-ignored) if needed.

**Next step:** TODO.md step 14 — docs: update `docs/frontend.md` and
`docs/decisions.md` (chat-history decision, option A layout,
stored-command-string decision); update `HANDOFF.md`/`TODO.md`; commit.
Spotted during step 13, fix in step 14: `backend/README.md` is stale in two
places — the API table is missing `DELETE /api/audio` (clear), and the
`command` field blurb still says "the UI shows a live preview built
client-side" (the live preview is gone; the UI shows the stored string via
the reply's three-dot menu).