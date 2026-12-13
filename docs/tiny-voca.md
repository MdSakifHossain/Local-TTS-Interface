# tiny-voca specifics (verified)

- **2 voices: `M2` / `F2`** (from `model-materials/tiny-voca/props.json` + the proven
  `command.sh`). Default voice: `M2`. Both speak English — expose both, no
  filtering.
- **No special flags** — no `--tts-lang`, no `--temp`. Config `args: []`,
  `lang` omitted.
- **No text chunking** in `llama-tts` (same as Kokoro — see `docs/kokoro.md`).
- **Long-text behavior verified in B2 (2026-12-13):** no truncation, fully
  linear. Measured (voice M2, CPU): 127 words → 31.9 s audio, 381 words →
  95.0 s, 762 words → 189.6 s — a constant ~0.249 s of audio per word.
- **Speed: ~90× realtime — the fastest model so far.** 762 words synthesized
  in ~2.3 s wall (~0.003 s/word marginal; ~1.2 s for 381 words). llama-tts
  timings show it is **single-pass / non-autoregressive**: `prompt eval 0.03s
  + generation 0.00s + vocoder ~1.0s` — the vocoder dominates, so wall time
  scales with audio length, not decode steps. Contrast: Kokoro-82M is ~3.6×
  realtime (~0.086 s/word). Don't copy either number to other models.
- **Practical text cap:** the 120 s `tts.timeoutMs` allows ~40k words by time
  (~10k s of audio) — time is not the binding constraint here; audio size is
  (48 KB/s → ~460 MB WAV at the timeout ceiling). Fine for real use; if the
  Phase C UI ever wants a warning, this model is effectively uncapped.
- One-shot load + synthesis observed ~1.2 s total (381-word run, cache-warm).