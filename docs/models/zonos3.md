# ZONOS3-Mini

Onboarded in B6. Config: `backend/config/models.json` (ids `zonos3-q8_0-f32`,
`zonos3-bf16-f32`).

## Config

- **Quant:** Q8_0 (`ZONOS3-Mini-Q8_0.gguf`) + fixed `mmproj-ZONOS3-Mini-F32.gguf`,
  snapshot `932e429e…`. BF16 (`ZONOS3-Mini-BF16.gguf`, same F32 mmproj) also
  exposed as `zonos3-bf16-f32`.
- **Voices:** all 27 exposed in `models.json`; default
  `Savannah_en-American_F_1`. Unknown voice → 400 (route-level validation).
- **Flags:** none (no `--tts-lang`, no `--temp`; plain `llama-tts -m -mm -p
  --tts-voice --output`).
- **Output:** 44.1 kHz mono 16-bit PCM WAV (highest of any model so far).

## Smoke test (B6)

Default voice + `Gaspard_fr_M_1` → 201 + valid WAV. Error paths: 404 unknown
model, 400 empty text / bad JSON / unknown voice. `/status` showed
`{busy:true, queue:1}` mid-generation. `bun test`: 73 pass.

## Open question

Long text (1440 words) → 201, but only **33.5 s** of audio — far below the
~450 s expected at the observed ~3 words/s speech rate, so long input is
likely **silently truncated** like chatterbox (512-frame cap). Not yet pinned
down.

## Voice cloning (verified live 2026-12-25 — planning only, feature not implemented)

- `--tts-speaker-file <clip>` clones via the release speaker encoder
  ("embedding" speaker mode); first 60 s of the clip used (llama.cpp docs).
  wav or mp3 both work. **No transcript needed.**
- Mutually exclusive with `--tts-voice` (engine error `--tts-voice and
  --tts-speaker-file cannot be used together`, exit 1). Clone mode must
  omit the voice flag.
- **Minimum clip length — SILENT failure:** a 1 s clip produced 0.07 s of
  audio with **exit 0** (effectively broken, no error). 3 s clips work
  normally (1.2 s audio for 3 words — plausible). Chatterbox has no such
  threshold (0.3 s fine). The engine does not enforce a minimum — UI should
  recommend ≥ 3 s clips for ZONOS3 (enforcement decision open, see
  `HANDOFF.md`).
- Live run: `Public/nusrat.mp3` → valid 44.1 kHz WAV, ~34 s wall
  (load-dominated). Artifacts + A/B files in `scratch/voice-cloning/`.