# chatterbox specifics (verified)

- **Quant decided (B5): Q8_0** — model `chatterbox-Q8_0.gguf` (0.56 GB) +
  `mmproj-chatterbox-F16.gguf` (0.60 GB), snapshot `a5c19d4a…`
  (ggml-org/chatterbox-GGUF). BF16 (1.0 GB) is also in the local cache and
  is now exposed as a separate config entry `chatterbox-bf16-f16` (same F16
  mmproj; `TODO.md` D4). Practical pick over BF16: half the size / faster
  load, consistent
  with choosing a practical quant (LFM3 went Q4_K_M, not BF16). The user's
  `command.sh` runs both quants for A/B comparison — quality verdict is the
  user's, not measured here.
- **The only model that passes `--tts-lang en`** — via config `"lang": "en"`
  (`docs/decisions.md` #4). No `--tts-voice`: fixed default voice, no
  `voices`/`defaultVoice` in config (same convention as Soprano). llama-tts
  logs `no --tts-voice given, speaking with "default"` and uses the model's
  predefined `default` voice automatically.
- **Unknown voice → 502, not 400.** Unlike Soprano (where passing a voice was
  a verified no-op), chatterbox's llama-tts pipeline **validates** the voice:
  an unknown name exits 1 (`unknown voice "…", the model has: default`) → the
  runner surfaces it as a 502 with the stderr tail. The service's early 400
  only fires for models with a non-empty `voices` list, so this is expected
  behaviour with the current config. If a clean 400 is ever wanted:
  `voices: ["default"]` + `defaultVoice: "default"` (would then pass
  `--tts-voice default` on every request — re-verify first).
- **Hard audio cap: 512 frames ≈ 20.5 s per generation.** The llama.cpp
  chatterbox pipeline doesn't override the base `max_frames()` (512 frames;
  40 ms/frame → 20.48 s). Text longer than that is **silently truncated** —
  verified directly: 307 words → exactly 512 frames / 20.48 s of audio. This
  is an engine-side cap, not a timeout or config issue. UI note: the
  counter/warning must account for it (per-model, like Soprano's ~277-word
  cap). `-n` limits output length but cannot raise this.
- **Output format: 24 kHz mono 16-bit PCM** (same as tiny-voca / LFM3).
- **Speed (preliminary — deep per-model testing deferred to the post-Phase-D pass):**
  ~15 s fixed load per one-shot spawn + generation at roughly realtime
  (~0.25 s of audio per input word, text-dependent). Runs vary ±2× between
  identical texts (observed 28 s vs 67 s for the same 44-word text) — don't
  trust single runs. Under the 120 s `tts.timeoutMs` the practical ceiling is
  ~300 words, but the 512-frame audio cap bites first for dense text.
- `TEMP=0` in `command.sh` is defined but **never passed**; `props.json`
  defaults (temperature 0.8 / top_k 0) are engine defaults — don't add either
  without re-verifying (same note as LFM3).
- Error paths verified live (B5): 404 unknown model, 400 empty text, 400 bad
  JSON, 502 unknown voice (llama-tts rejects). `/status` reports
  `{busy: true, queue: 1}` correctly mid-generation. Valid 24 kHz WAVs for
  all successful runs.