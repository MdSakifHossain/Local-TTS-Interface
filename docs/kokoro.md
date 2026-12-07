# Kokoro specifics (verified)

- Only the 28 American/British voices are configured; `speak` rejects others
  with 400. English only — non-English needs `raw_prompt` phonemes (out of
  scope, user declined). Don't "fix" this.
- `--tts-lang` `en-us`/`en-gb` maps to the API's optional `lang`.
- No voice cloning, no streaming. `speed` intentionally not exposed.
- Text >510 phonemes auto-split server-side. Model starts ~1 s; short
  synthesis ~1–2 s CPU.
