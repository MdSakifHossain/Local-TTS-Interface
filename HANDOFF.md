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

**Phase D complete.** D1–D5 done: entries `soprano-q8_0-f16`,
`lfm3-bf16-bf16`, `lfm3-q8_0-q8_0`, `chatterbox-bf16-f16`,
`zonos3-bf16-f32` added; `bun test` green; live smoke tests passed for every
entry (speak → 201 + valid 16-bit mono WAV, records deleted afterwards).
All 3 LFM3 quants are wired in (BF16/Q8_0 use mmproj matching their quant,
unlike the Q4_K_M entry's Q4_0 mmproj). chatterbox BF16 keeps the same F16
mmproj as the Q8_0 entry. zonos3 BF16 keeps the same F32 mmproj as the Q8_0
entry.

**Naming convention set by user (applies to every config entry — ALL entries
now follow it):** id = `<model>-<model_quant>-<mmproj_quant>` (quants as in
filenames, lowercased), displayName = `<Model> (<model_quant>,
<mmproj_quant>)`. Full registry: `kokoro-f32-f16`, `tiny-voca-f32-f32`,
`soprano-f32-f16`, `soprano-q8_0-f16`, `lfm3-q4_k_m-q4_0`, `lfm3-bf16-bf16`,
`chatterbox-q8_0-f16`, `chatterbox-bf16-f16`, `zonos3-q8_0-f32`. The D5 id
in `TODO.md` follows the same scheme.

After D5 (now done): full testing pass over every model/quant variant
(user-scheduled — not before; then any other work).

## Next step

None from the agent — wait for the user to schedule the full testing pass
(see `TODO.md`). Note: the running backend picks up `models.json` changes
only on restart/reload; the dev stack (`bun run dev`) was left running with
the new entry loaded.