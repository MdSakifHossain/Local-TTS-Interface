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

**Phase D in progress.** D1 (Soprano Q8_0), D2 (LFM3 BF16) and D3 (LFM3
Q8_0 — pulled into the D2 session at the user's request) done: entries
`soprano-q8_0-f16`, `lfm3-bf16-bf16`, `lfm3-q8_0-q8_0` added; `bun test`
green; live smoke tests passed (speak → 201 + valid 16-bit mono WAV, records
deleted afterwards). LFM3 BF16/Q8_0 use mmproj matching their quant, unlike
the Q4_K_M entry's Q4_0 mmproj. All 3 LFM3 quants are now wired in.

**Naming convention set by user (applies to every config entry — ALL entries
now follow it):** id = `<model>-<model_quant>-<mmproj_quant>` (quants as in
filenames, lowercased), displayName = `<Model> (<model_quant>,
<mmproj_quant>)`. Full registry: `kokoro-f32-f16`, `tiny-voca-f32-f32`,
`soprano-f32-f16`, `soprano-q8_0-f16`, `lfm3-q4_k_m-q4_0`, `lfm3-bf16-bf16`,
`chatterbox-q8_0-f16`, `zonos3-q8_0-f32`. D4–D5 ids in `TODO.md` follow the
same scheme.

D4–D5 remain (full specs in `TODO.md` Phase D). After D5: full testing pass
over every model/quant variant (user-scheduled).

## Next step

**D4 — add the chatterbox BF16 entry** (id `chatterbox-bf16-f16`,
displayName `chatterbox (BF16, F16)` — see naming convention above) to
`backend/config/models.json`: copy the existing `chatterbox-q8_0-f16` entry
(same snapshot dir), swap model to `chatterbox-BF16.gguf`, keep the **same**
`mmproj-chatterbox-F16.gguf` and `lang: "en"` (model file verified present in
the cache). Then `bun test` + one small live curl smoke test.