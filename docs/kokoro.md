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
  **Long-text behavior verified in B1 (2026-12-13):** llama-tts synthesizes
  the full text with no truncation — 681 words produced 213 s of audio,
  exactly proportional to a 340-word run (106 s). CPU generation scales
  linearly at ~0.086 s/word, so the default `tts.timeoutMs` (120000) caps
  usable text at roughly 1400 words; longer inputs will 504. This is a
  **time budget, not a hard cap** — raising `tts.timeoutMs` raises the word
  ceiling proportionally; neither llama-tts nor the model imposes an
  input-size limit. No context limit hit up to ~700 words. This rate is
  **Kokoro-specific** on this CPU — other models differ (see
  `model-backlog.md`); don't reuse this number.
- One-shot load + synthesis observed ~1 s (cache-warm) to ~4 s CPU
  (A5/A6 live smoke tests).
