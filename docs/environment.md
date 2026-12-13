# Environment facts (machine-specific — verify if relevant)

- llama.cpp build dir: `/home/sakif/Projects/Applications/llama.cpp/build/bin/`
  (1.1.0-dev, build 12976). **CPU-only — never add `-ngl`.** Contains both:
    - `llama-tts` — `/home/sakif/Projects/Applications/llama.cpp/build/bin/llama-tts`
      — the one-shot TTS engine the backend uses (the only engine it spawns).
    - `llama-server` — present but **unused**: Phase A removed all
      llama-server machinery from the backend (`docs/decisions.md` #1).
- Kokoro weights (both needed; TTS models require the mmproj):
  `~/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666/`
  → `Kokoro-82M-F32.gguf` + `mmproj-Kokoro-82M-F16.gguf`.
  If the snapshot hash changes, fix `models.json`, not code.
- tiny-voca weights (B2): `~/.cache/huggingface/hub/models--ggml-org--tiny-voca-GGUF/snapshots/cd50a37f77b8b75923624e1d70f9ea202fe4e969/`
  → `tiny-voca-F32.gguf` + `mmproj-tiny-voca-F32.gguf` (note: F32 mmproj,
  unlike Kokoro's F16). F32 is the only quant in the cache.
- Soprano weights (B3): `~/.cache/huggingface/hub/models--ggml-org--Soprano-1.1-80M-GGUF/snapshots/29f9f7b1871033ff9f35aa08cc6c44d2f324809a/`
  → `Soprano-1.1-80M-F32.gguf` + `mmproj-Soprano-1.1-80M-F16.gguf` (Q8_0 model
  quant also in the cache; F32 is what `models.json` uses).
- **Never touch ports 9931 / 46789** (user's own llama-router / Qwen server).
  Backend 3100. Models use **no ports** anymore (Phase A) — the old Kokoro
  9940 reservation is retired.
