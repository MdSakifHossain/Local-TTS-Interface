# Kokoro specifics (verified)

- **54 voices; expose the FULL list** (scope decision, `docs/decisions.md` —
  the user verified every voice speaks perfect English regardless of its
  name's language hint). This **supersedes** the old "only 28 configured"
  restriction. Don't "fix" this by filtering.
- English only — non-English needs `raw_prompt` phonemes (out of scope, user
  declined). Don't "fix" this.
- **No `--tts-lang`** for Kokoro: its config entry omits `lang` (only
  chatterbox passes `--tts-lang en`). The API accepts an optional per-request
  `lang`, but Kokoro's config sets none.
- No voice cloning, no streaming. `speed` intentionally not exposed.
- **No text chunking in `llama-tts`** (verified in llama.cpp
  `tools/tts/tts.cpp` — no split/chunk logic). The old "text >510 phonemes
  auto-split" behavior was `llama-server`-only and is gone with it.
  Long-text behavior on the one-shot path is unverified — check during B1.
- One-shot load + synthesis observed ~1 s (cache-warm) to ~4 s CPU
  (A5/A6 live smoke tests).
