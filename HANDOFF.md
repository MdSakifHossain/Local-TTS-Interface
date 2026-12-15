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

**Phase D in progress.** D1 (Soprano Q8_0) done: entry `soprano-q8_0-f16`
added (same snapshot dir as the F32 entry, model `Soprano-1.1-80M-Q8_0.gguf`,
mmproj unchanged, `args: ["--temp", "0"]`); `bun test` green; live smoke test
passed (speak → 201 + valid 16-bit mono 32 kHz WAV, record deleted
afterwards). Note: Soprano has no voices in config (no `--voice` flag in its
`command.sh`), so the entry has none either — that's correct, not an
omission.

**Naming convention set by user (applies to every config entry):**
id = `<model>-<model_quant>-<mmproj_quant>` (quants as in filenames,
lowercased), displayName = `<Model> (<model_quant>, <mmproj_quant>)`. Both
soprano entries follow it (`soprano-f32-f16`, `soprano-q8_0-f16`); D2–D5 ids
in `TODO.md` updated accordingly. The five pre-existing single-quant entries
(kokoro, tiny-voca, lfm3, chatterbox, zonos3) still use their old short ids —
renaming them is an open question, not done.

D2–D5 remain, one per session (full specs in `TODO.md` Phase D). After D5:
full testing pass over every model/quant variant (user-scheduled).

## Next step

**D2 — add the LFM3 BF16 entry** (id `lfm3-bf16-bf16`, displayName
`LFM3-Audio-2B (BF16, BF16)` — see naming convention above) to
`backend/config/models.json`: copy the existing `lfm3` entry (same snapshot
dir), swap model to `LFM3-Audio-2B-BF16.gguf` **and** mmproj to
`mmproj-LFM3-Audio-2B-BF16.gguf` (mmproj matches the quant here, unlike the
Q4_K_M entry's Q4_0 mmproj); keep voices `male`/`female`, default `male`.
Then `bun test` + one small live curl smoke test.