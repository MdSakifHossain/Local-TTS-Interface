# LFM3-Audio-2B specifics (verified)

- **Two voices: `male` / `female`** (`props.json` voices list). Config:
  `voices: ["male", "female"]`, `defaultVoice: "male"`. Unknown voices →
  helpful 400 from the service (verified live).
- **Quant decided (B4): Q4_K_M** — model `LFM3-Audio-2B-Q4_K_M.gguf` (1.1 GB)
  paired with `mmproj-LFM3-Audio-2B-Q4_0.gguf` (0.2 GB). Note the naming
  exception from `docs/model-backlog.md`: Q4_K_M models use the **Q4_0**
  mmproj (every other quant's mmproj matches the model quant). BF16 and Q8_0
  are also in the local cache; if ever wanted they become separate config
  entries. Snapshot `16545e15…` (LiquidAI/LFM3-Audio-2B-GGUF).
- **No special flags.** Mirrors the proven `command.sh`: `-m`, `-mm`, `-p`,
  `--tts-voice`, `--output`. No `--temp`, no `--tts-lang` (`args: []`,
  `lang` omitted). The `temperature: 0` / `top_k: 1` in `props.json` are
  llama-server-era defaults, not something `command.sh` passes — don't add
  them without re-verifying.
- **Output format: 24 kHz mono 16-bit PCM** — same as tiny-voca, unlike
  Soprano's 32 kHz.
- **Speed: ~0.03 s/word marginal, ~4 s model load (cache-warm).** 625 words →
  41.0 s of audio in 23.0 s wall (~1.8× realtime); 19-word runs: 4.9 s warm,
  9.7 s cold. Two-point fit (19 vs 625 words, warm): ~4.3 s fixed load +
  ~0.030 s/word. Audio density is text-dependent (the 625-word test text
  produced unusually short audio per word) — the wall-time rate is the
  reliable figure. Don't copy other models' numbers here.
- **No hard text cap found.** 625 words → clean 201, no "prompt does not fit
  in the context" (Soprano-style) error; `props.json` declares `n_ctx`
  128000. Under the shared 120 s `tts.timeoutMs` the practical ceiling is
  ~3500+ words — effectively uncapped; the timeout is the guard (same shape
  as Kokoro/tiny-voca, unlike Soprano).
- Error paths verified live (B4): 404 unknown model, 400 empty text, 400 bad
  JSON, 400 unknown voice. Both voices produce valid WAVs; `/status` reports
  `{busy, queue}` correctly.