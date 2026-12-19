# Soprano-1.1-80M specifics (verified)

- **Fixed voice — no `--tts-voice` flag.** The model has one built-in voice
  (no `voices` array in `model-materials/Soprano-1.1-80M/props.json`, unlike the other
  models). Config declares no `voices` / `defaultVoice`. Passing a `voice` in
  a request is accepted (201) but is a **no-op**: with `--temp 0` generation is
  deterministic, and the WAVs with and without a voice were byte-identical
  (verified in B3).
- **Special flag: `--temp 0`** (per `docs/model-backlog.md` + the proven
  `command.sh`). Makes output deterministic (verified: identical md5 across
  runs). Config `args: ["--temp", "0"]`, `lang` omitted.
- **Output format: 32 kHz mono 16-bit PCM** — note this differs from
  tiny-voca's 24 kHz.
- **Hard text cap: ~277 words** (test text) — the binding constraint for this
  model, far tighter than the 120 s timeout. `llama-tts` tokenizes the whole
  prompt and refuses when it doesn't fit the context: 277 words → 201, 278+
  → exit 1 → clean 502 (`soprano prompt does not fit in the context`). No
  truncation — hard fail. Raising the context does **not** help (verified:
  `-c 1024` still fails at 381 words) — it's a pipeline limit, not a config
  artifact. The cap is text-dependent (token-based); ~277 words is the
  measured figure for the onboarding test text.
- **Speed: ~8× realtime, ~32 ms/word.** 127 words → 32.7 s of audio in 4.06 s
  wall (includes ~0.7 s model load). Audio density ~0.258 s audio/word —
  similar to tiny-voca's 0.249 — but wall time is ~9× slower: tiny-voca is
  single-pass / vocoder-bound, Soprano decodes audio tokens step by step.
  Don't copy either model's numbers to other models.
- **Long-text behavior:** no truncation; over-cap text 502s (see cap above).
  381 / 762-word runs → 502, as expected.
- One-shot load + first synthesis observed ~0.7 s total (fresh server, weights
  page-cache-warm).
- Error paths verified live (B3): 404 unknown model, 400 empty text, 400 bad
  JSON, 502 over-cap text.