# Environment facts (machine-specific — verify if relevant)

- llama.cpp build dir: `/home/sakif/Projects/Applications/llama.cpp/build/bin/`
  (1.1.0-dev, build 12976). **CPU-only — never add `-ngl`.** Contains both:
    - `llama-server` — the old persistent engine (being retired; see
      `docs/decisions.md`).
    - `llama-tts` — `/home/sakif/Projects/Applications/llama.cpp/build/bin/llama-tts`
      — the one-shot TTS engine the rewrite uses.
- Kokoro weights (both needed; TTS models require the mmproj):
  `~/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666/`
  → `Kokoro-82M-F32.gguf` + `mmproj-Kokoro-82M-F16.gguf`.
  If the snapshot hash changes, fix `models.json`, not code.
- **Never touch ports 9931 / 46789** (user's own llama-router / Qwen server).
  Backend 3100, Kokoro 9940.
