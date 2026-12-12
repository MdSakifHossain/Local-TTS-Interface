# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in
  `AGENTS.md` and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Current state

**A1 done.** New pure module `backend/src/models/llama-tts.js` exports
`buildLlamaTtsArgs(model, text, voice, lang, outputPath, config)` → argv[]
mirroring the `void/*/command.sh` flags (`-m`, `-mm` when set, `-p`,
`--tts-voice` when set, `--tts-lang` when set, model `args` — e.g. Soprano's
`--temp 0` — then `--output` last). Unit-tested in
`backend/tests/llama-tts-args.test.js` (5 tests; full suite 73 pass).

**Signature note:** the binary path comes from `config.llamaTtsPath` (6th
argument), since it lives at config top level, not per-model. A3 must add
`llamaTtsPath` to `config.js` + `models.example.json`.

Everything else is unchanged: the old `llama-server` design is still live
until A2–A6 retire it; `backend/config/models.json` still does not exist.

## Open items (decide during the relevant step)

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.

## Next step

`TODO.md` → **Phase A2** (one-shot runner + global queue). Work the phases in
order, **one session per step**, check items off in `TODO.md`, and update this
file. Do NOT re-litigate the locked decisions — they are in `docs/decisions.md`.
