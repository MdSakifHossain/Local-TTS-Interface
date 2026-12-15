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

**Phase D in progress.** D1 (Soprano Q8_0), D2 (LFM3 BF16), D3 (LFM3 Q8_0 —
pulled into the D2 session at the user's request) and D4 (chatterbox BF16)
done: entries `soprano-q8_0-f16`, `lfm3-bf16-bf16`, `lfm3-q8_0-q8_0`,
`chatterbox-bf16-f16` added; `bun test` green; live smoke tests passed
(speak → 201 + valid 16-bit mono WAV, records deleted afterwards). All 3
LFM3 quants are wired in (BF16/Q8_0 use mmproj matching their quant, unlike
the Q4_K_M entry's Q4_0 mmproj). chatterbox BF16 keeps the same F16 mmproj
as the Q8_0 entry.

**Naming convention set by user (applies to every config entry — ALL entries
now follow it):** id = `<model>-<model_quant>-<mmproj_quant>` (quants as in
filenames, lowercased), displayName = `<Model> (<model_quant>,
<mmproj_quant>)`. Full registry: `kokoro-f32-f16`, `tiny-voca-f32-f32`,
`soprano-f32-f16`, `soprano-q8_0-f16`, `lfm3-q4_k_m-q4_0`, `lfm3-bf16-bf16`,
`chatterbox-q8_0-f16`, `chatterbox-bf16-f16`, `zonos3-q8_0-f32`. The D5 id
in `TODO.md` follows the same scheme.

D5 remains (full spec in `TODO.md` Phase D). After D5: full testing pass
over every model/quant variant (user-scheduled).

## Next step

**D5 — add the ZONOS3-Mini BF16 entry** (id `zonos3-bf16-f32`,
displayName `ZONOS3-Mini (BF16, F32)` — see naming convention above) to
`backend/config/models.json`: copy the existing `zonos3-q8_0-f32` entry
(same snapshot dir), swap model to `ZONOS3-Mini-BF16.gguf`, keep the
**same** `mmproj-ZONOS3-Mini-F32.gguf`, copy the 27-voice list + default
voice (`Savannah_en-American_F_1`). Verify the model file is present in the
cache first. Then `bun test` + one small live curl smoke test.