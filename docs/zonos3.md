# ZONOS3-Mini

Onboarded in B6. Config: `backend/config/models.json` (id `zonos3-q8_0-f32`).

## Config

- **Quant:** Q8_0 (`ZONOS3-Mini-Q8_0.gguf`) + fixed `mmproj-ZONOS3-Mini-F32.gguf`,
  snapshot `932e429e…`. BF16 also in the local HF cache — separate config entry
  if ever wanted.
- **Voices:** all 27 exposed in `models.json`; default
  `Savannah_en-American_F_1`. Unknown voice → 400 (route-level validation).
- **Flags:** none (no `--tts-lang`, no `--temp`; plain `llama-tts -m -mm -p
  --tts-voice --output`, per `model-materials/ZONOS3-Mini/command.sh`).
- **Output:** 44.1 kHz mono 16-bit PCM WAV (highest of any model so far).

## Smoke test (B6)

Default voice + `Gaspard_fr_M_1` → 201 + valid WAV. Error paths: 404 unknown
model, 400 empty text / bad JSON / unknown voice. `/status` showed
`{busy:true, queue:1}` mid-generation. `bun test`: 73 pass.

## Open question

Long text (1440 words) → 201, but only **33.5 s** of audio — far below the
~450 s expected at the observed ~3 words/s speech rate, so long input is
likely **silently truncated** like chatterbox (512-frame cap). Not yet pinned
down; verify in the post-Phase-D testing pass (`TODO.md`).