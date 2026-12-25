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

## Voice cloning — step 4 done (speak integration), start at step 5 (frontend)

Step 4 is done, tested (132 pass), and live-smoke-tested: uploading a clip
and cloned-speaking on chatterbox works end to end (201; record `voice` =
library id; spawned command has `--tts-speaker-file`, no `--tts-voice`);
cloned voice on a non-cloning model → 400.

Implementation notes for context:

- `createTtsService` now takes `voiceLibrary`; a `voice` matching a library
  id selects cloned mode (clip file existence checked → 400 if missing).
  Unknown ids fall back to plain-voice validation (400 only when the model
  declares a `voices` list — chatterbox declares none, so an unknown voice
  there reaches the engine and fails as a 502; pre-existing behavior).
- `buildLlamaTtsArgs(model, text, voice, lang, outputPath, config, speakerFile)`
  — speakerFile appended as the last param; when set it emits
  `--tts-speaker-file` and omits `--tts-voice` (mutually exclusive).
- The runner threads `speakerFile` through `run` → `generate` → `synthesize`
  → `buildCommand`.

Frontend UX details (steps 5–6) still need discussing with the user before
implementation, per the planning session.