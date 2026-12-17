# Environment facts (machine-specific — verify if relevant)

- llama.cpp build dir: `~/Applications/llama.cpp/build/bin/`
  (1.1.0-dev, build 12976). **CPU-only — never add `-ngl`.** Contains both:
    - `llama-tts` — `~/Applications/llama.cpp/build/bin/llama-tts`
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
  quant also in the cache; both are wired into `models.json`).
- LFM3-Audio-2B weights (B4): `~/.cache/huggingface/hub/models--LiquidAI--LFM3-Audio-2B-GGUF/snapshots/16545e15b5d3a32fb419bc7a35a5874eff7ff830/`
  → `LFM3-Audio-2B-Q4_K_M.gguf` (1.1 GB) + `mmproj-LFM3-Audio-2B-Q4_0.gguf`
  (0.2 GB) — note the Q4_K_M model pairs with the **Q4_0** mmproj. BF16 and
  Q8_0 quants also in the cache (used by `lfm3-bf16-bf16` / `lfm3-q8_0-q8_0`).
- chatterbox weights (B5): `~/.cache/huggingface/hub/models--ggml-org--chatterbox-GGUF/snapshots/a5c19d4a1377a265a3488d13d9ef53314cc06e81/`
  → `chatterbox-Q8_0.gguf` (0.56 GB) + `mmproj-chatterbox-F16.gguf` (0.60 GB).
  BF16 quant (1.0 GB) also in the cache (used by `chatterbox-bf16-f16`).
- **System ffmpeg** (`/usr/bin/ffmpeg`, n9.1, `libmp3lame` present) — required
  for on-demand MP3 downloads (`GET /api/audio/:id?format=mp3`). The backend
  scans `PATH` per request; when missing it answers 503 with a
  `sudo pacman -S ffmpeg` hint.
- **Never touch ports 9931 / 46789** (user's own llama-router / Qwen server).
  Backend 3100. Models use **no ports** anymore (Phase A) — the old Kokoro
  9940 reservation is retired.
