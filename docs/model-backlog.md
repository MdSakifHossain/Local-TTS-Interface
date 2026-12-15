# Model plan (tiers + per-model specs)

Six TTS models, rolled out **one per session** (onboarding complete —
Phases A–C done; checklists removed from `TODO.md`). Quant variants are now
scheduled **one per session** — see `TODO.md` Phase D. All voices speak
English (user-verified) — expose each model's **full** voice list, no language
filtering. Each `model-materials/<model>/` directory holds the user-tested
`command.sh` (the proven llama-tts invocation for voice/audio generation) and
`props.json` (model metadata: voices, properties). Per-model flags mirror
`command.sh`; exact voice lists are in both files.

Quantization per model: one primary quant was picked at onboarding (see
Notes). The extra quants already in the local HF cache are now **scheduled**
as separate config entries — `TODO.md` Phase D: Soprano +Q8_0, LFM3 +BF16
+Q8_0, chatterbox +BF16, ZONOS3 +BF16. Verified config-only: no hardcoded
model ids in backend/frontend code, so new entries work without code changes.

## Tier 1 (do first, one at a time)

| #   | Model           | Model file                   | mmproj                            | Voices           | Special flags                          | Status |
| --- | --------------- | ---------------------------- | --------------------------------- | ---------------- | -------------------------------------- | :----: |
| 1   | Kokoro-82M      | `Kokoro-82M-F32.gguf`        | `mmproj-Kokoro-82M-F16.gguf`      | 54 (all)         | —                                      |   ☑    |
| 2   | tiny-voca       | `tiny-voca-F32.gguf`         | `mmproj-tiny-voca-F32.gguf`       | 2 (M2, F2)       | —                                      |   ☑    |
| 3   | Soprano-1.1-80M | `Soprano-1.1-80M-F32.gguf`   | `mmproj-Soprano-1.1-80M-F16.gguf` | fixed (no flag)  | `--temp 0`                             |   ☑    |
| 4   | LFM3-Audio-2B   | `LFM3-Audio-2B-<quant>.gguf` | per-quant mmproj                  | 2 (male, female) | Q4_K_M pairs with `mmproj-…-Q4_0.gguf` |   ☑    |

## Tier 2 (after Tier 1)

| #   | Model       | Model file                 | mmproj                                    | Voices            | Special flags   | Status |
| --- | ----------- | -------------------------- | ----------------------------------------- | ----------------- | --------------- | :----: |
| 5   | chatterbox  | `chatterbox-<quant>.gguf`  | `mmproj-chatterbox-F16.gguf`              | default (no flag) | `--tts-lang en` |   ☑    |
| 6   | ZONOS3-Mini | `ZONOS3-Mini-<quant>.gguf` | `mmproj-ZONOS3-Mini-F32.gguf` (fixed F32) | 27 (all)          | —               |   ☑    |

## Notes

- Weights live under `~/.cache/huggingface/hub/models--*/snapshots/<hash>/`.
  If a snapshot hash changes, fix `models.json`, not code (see
  `docs/environment.md`).
- Available quants (from the user's test scripts): Kokoro F32; tiny-voca F32;
  Soprano F32 / Q8_0; LFM3 BF16 / Q8_0 / Q4_K_M; chatterbox BF16 / Q8_0;
  ZONOS3 BF16 / Q8_0.
- LFM3 mmproj naming follows the model quant (`mmproj-<model>-<quant>.gguf`),
  **except** Q4_K_M, which uses the Q4_0 mmproj.
- Flip a row to ☑ when the model is onboarded (and tick it in `TODO.md`).
- **Kokoro quant decided (B1):** F32 is the only quant in the local HF cache
  and the one the user's test scripts use — exposed as the primary (and only)
  quant. If other quants are ever wanted, they become separate config entries.
- **tiny-voca quant decided (B2):** F32 — the only quant in the local HF
  cache (model + F32 mmproj, snapshot `cd50a37f…`) and the one the user's
  test script uses. Same rule as Kokoro: other quants would be separate
  config entries. Long-text rate measured: ~0.003 s/word (~90× realtime,
  vocoder-bound) — see `docs/tiny-voca.md`.
- **Soprano quant decided (B3):** F32 — the quant the backlog table specs and
  the user's test script uses. Q8_0 is also in the local cache; both are now
  exposed: `soprano-f32-f16` + `soprano-q8_0-f16` (`TODO.md` D1). Fixed voice (no flag); `--temp 0` makes
  output deterministic. Hard text cap ~277 words (502 beyond — not a timeout
  or config issue); ~8× realtime, ~32 ms/word — see `docs/soprano.md`.
- **LFM3 quant decided (B4):** Q4_K_M — model `LFM3-Audio-2B-Q4_K_M.gguf`
  paired with `mmproj-LFM3-Audio-2B-Q4_0.gguf` (the naming exception above:
  Q4_K_M uses the Q4_0 mmproj). BF16 / Q8_0 also in the local cache;
  scheduled as separate config entries `lfm3-bf16-bf16` / `lfm3-q8_0-q8_0` (`TODO.md`
  D2/D3 — each paired with its matching-quant mmproj). No special flags; 24 kHz output; ~0.03 s/word
  marginal, no hard cap found up to 625 words — see `docs/lfm3.md`.
- **chatterbox quant decided (B5):** Q8_0 — model `chatterbox-Q8_0.gguf`
  (0.56 GB) + fixed `mmproj-chatterbox-F16.gguf` (0.60 GB), snapshot
  `a5c19d4a…`. BF16 (1.0 GB) also in the local cache; scheduled as
  separate config entry `chatterbox-bf16-f16` with the same F16 mmproj (`TODO.md`
  D4). Only model passing `--tts-lang en` (config `lang`); fixed
  `default` voice (no flag — llama-tts auto-picks it). **Hard audio cap
  512 frames ≈ 20.5 s** (llama.cpp base `max_frames()`; longer text silently
  truncated — verified at 307 words). Unknown voice → llama-tts exit 1 → 502
  (unlike Soprano's no-op). See `docs/chatterbox.md`.
- **ZONOS3-Mini quant decided (B6):** Q8_0 — model `ZONOS3-Mini-Q8_0.gguf` +
  fixed `mmproj-ZONOS3-Mini-F32.gguf`, snapshot `932e429e…`. BF16 also in the
  local cache; scheduled as separate config entry `zonos3-bf16-f32` with the same
  F32 mmproj (`TODO.md` D5). Full 27-voice list exposed
  (default `Savannah_en-American_F_1`); no special flags. 44.1 kHz output.
  Long-text sanity: 1440 words → 201 but only 33.5 s of audio — suspected
  silent truncation like chatterbox; verify in
  the post-Phase-D testing pass.
- **Long-text rate is per-model — measure it at each onboarding (B2–B6).**
  CPU seconds-per-word scales with model size, so every model has its own
  practical text cap under the shared `tts.timeoutMs`. Do a long-text sanity
  check during the step and record the number in that model's doc file
  (pattern: `docs/kokoro.md`). Do not copy Kokoro's ~1400-word figure to
  other models.
