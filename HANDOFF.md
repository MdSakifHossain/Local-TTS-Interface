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

**Phase D in progress.** D1 (Soprano Q8_0) and D2 (LFM3 BF16) done: entries
`soprano-q8_0-f16` and `lfm3-bf16-bf16` added; `bun test` green; live smoke
tests passed (speak → 201 + valid 16-bit mono WAV, records deleted
afterwards). LFM3 BF16 uses `mmproj-LFM3-Audio-2B-BF16.gguf` (mmproj matches
the quant, unlike the Q4_K_M entry's Q4_0 mmproj).

**Naming convention set by user (applies to every config entry — ALL entries
now follow it):** id = `<model>-<model_quant>-<mmproj_quant>` (quants as in
filenames, lowercased), displayName = `<Model> (<model_quant>,
<mmproj_quant>)`. Full registry: `kokoro-f32-f16`, `tiny-voca-f32-f32`,
`soprano-f32-f16`, `soprano-q8_0-f16`, `lfm3-q4_k_m-q4_0`, `lfm3-bf16-bf16`,
`chatterbox-q8_0-f16`, `zonos3-q8_0-f32`. D3–D5 ids in `TODO.md` follow the
same scheme.

D3–D5 remain, one per session (full specs in `TODO.md` Phase D). After D5:
full testing pass over every model/quant variant (user-scheduled).

## Next step

**D3 — add the LFM3 Q8_0 entry** (id `lfm3-q8_0-q8_0`, displayName
`LFM3-Audio-2B (Q8_0, Q8_0)` — see naming convention above) to
`backend/config/models.json`: copy the existing `lfm3-q4_k_m-q4_0` entry
(same snapshot dir), swap model to `LFM3-Audio-2B-Q8_0.gguf` **and** mmproj to
`mmproj-LFM3-Audio-2B-Q8_0.gguf` (mmproj matches the quant here); keep voices
`male`/`female`, default `male`. Both files verified present in the snapshot
dir. Then `bun test` + one small live curl smoke test.