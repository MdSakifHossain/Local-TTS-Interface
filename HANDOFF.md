# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in `AGENTS.md`
  and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Current state

**Phase B1 done — Kokoro-82M is onboarded.** `backend/config/models.json`
carries the full 54-voice list (from `void/Kokoro-82M/command.sh`), F32 quant
(only quant in the local HF cache; decision noted in `docs/model-backlog.md`),
no `lang` field. Live smoke test passed: 201 + valid 24 kHz PCM WAV (default
`af_heart` and `bm_george` voices), all error paths (404 unknown model, 400
unknown voice / empty text / bad JSON, 404 removed start endpoint).
**Long-text behavior verified** (was the open item): llama-tts does no
chunking and does not truncate — 681 words → 213 s of audio, proportional to
a 340-word run; ~0.086 s/word on CPU, so the default 120 s timeout caps text
at roughly 1400 words. Details in `docs/kokoro.md`. `bun test`: 73 pass.
Test audio records were deleted via the API (library empty).

## Open items

- Which quantization(s) to expose for the remaining models (models ship
  several). Kokoro is decided (F32). Default for the rest: pick one primary
  quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- The frontend still calls the removed start/stop endpoints (`api.ts`
  startModel/stopModel, `model-card.tsx` process-state UI) and reads `port` —
  stale until Phase C1, deferred by plan (backend-first). It doesn't crash;
  buttons just 404.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard, it's global config, and safe length is model-dependent (~1400 words
  is Kokoro-only). Recorded in `TODO.md` backlog + `backend/README.md`;
  revisit for Phase C if the UI wants a counter/warning.

## Next step

`TODO.md` → **Phase B2 — tiny-voca onboarding** (2 voices: M2 / F2; specs in
`docs/model-backlog.md`, proven command in `void/tiny-voca/command.sh`):
add the model entry to `backend/config/models.json`, pick the quantization
(F32 per the backlog notes — verify against the local HF cache), `bun test`
(dummy), then a real `curl` smoke test (speak + error paths + long-text
sanity). Tick the model off in `model-backlog.md` when done. One session per
step; update this file and `TODO.md` as you go. Do NOT re-litigate the locked
decisions — they are in `docs/decisions.md`.