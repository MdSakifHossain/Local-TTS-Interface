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

## Voice cloning — planning done 2026-12-25, implementation not started

Planning-only session (no code changes). Live-verified against the local
llama.cpp build (`~/Applications/llama.cpp`): **chatterbox and ZONOS3-Mini
clone via `--tts-speaker-file`** (wav/mp3, no transcript needed); the other
four models explicitly don't support it (llama.cpp `docs/multimodal/tts.md`).
Key engine facts (details in `docs/models/chatterbox.md` /
`docs/models/zonos3.md`):

- `--tts-voice` + `--tts-speaker-file` are **mutually exclusive** (engine
  error, exit 1, both models) → clone mode must omit the voice flag.
- **ZONOS3 silently fails on ~1 s clips** (0.07 s of audio, exit 0); 3 s+
  works. Chatterbox accepts 0.3 s clips. No engine-enforced minimum.
- Test artifacts + A/B listens in `scratch/voice-cloning/` (`cb-clone.wav`
  vs `cb-default.wav`, `zon-clone.wav` vs `zon-default.wav`). User listened:
  clone quality "not that accurate but impressive" → proceed.

**User decisions so far:** voice source = **upload via UI** (option A);
voices are a **global library** (not per-model) — one-time upload, reusable
across cloning-capable models. Sample clip: `Public/nusrat.mp3` (repo root,
currently **untracked** in git).

**Proposed design (not yet user-confirmed):** `voicesDir` + `index.json`
sidecar mirroring the audio library; routes `GET/POST/DELETE /api/voices` +
`GET /api/voices/:id/file`; per-model `voiceCloning: true` config flag;
`speak` resolves a library id → `--tts-speaker-file`, omitting `--tts-voice`.
Atomic steps drafted in `TODO.md` ("Voice cloning" 1–8); frontend UX details
(upload dialog placement, preview/delete UI) still to be discussed before
steps 6–7.

**Open questions — ask the user before implementing:**

1. `Public/nusrat.mp3`: seed as a sample voice on first run, or test fixture
   only? (User said "hardcode in models.json" — which they meant is unclear.)
   Also: commit `Public/nusrat.mp3` to git, or gitignore `Public/`?
2. ZONOS3 short-clip silent failure: UI hint only (recommend ≥ 3 s), or
   reject short uploads (needs an ffprobe duration check)?
3. Upload constraints: wav/mp3 only + 25 MB size cap proposed — OK?