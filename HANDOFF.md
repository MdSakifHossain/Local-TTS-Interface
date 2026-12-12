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

**A3 done (config schema v2, additive).** `backend/src/config.js`:

- New optional top-level `llamaTtsPath` (string, `~`-expanded, defaults to
  `null`). New optional per-model `mmprojPath` (string, `~`-expanded) and
  `lang` (string); both default to `null` and flow through the normalized
  model object (the A1 argv builder already reads `model.mmprojPath`).
- Old fields (`llamaServerPath`, per-model `port`) are still **required** —
  the old `llama-server` design stays wired until A4–A6, so old configs keep
  working.
- `tts.timeoutMs`, `process.startupTimeoutMs`, `process.shutdownGraceMs` are
  now validated as integers ≥ 1 (were unvalidated `Number()`). These are the
  runner's knobs; the queue itself is unbounded per `docs/decisions.md` #2 —
  deliberately no queue-depth knob.
- `config/models.example.json` demonstrates the v2 schema (kokoro + a
  chatterbox entry showing `lang: "en"`; old fields kept for now).
  `backend/README.md` config section updated; test count corrected to 70.
- Suite: **70 pass** (was 64; +6 config tests).

## Open items (decide during the relevant step)

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- A4 wiring notes: feed `createRunner` from config — `timeoutMs:
  config.tts.timeoutMs`, `shutdownGraceMs: config.process.shutdownGraceMs`,
  and the runner reads `config.llamaTtsPath` + `model.mmprojPath`/`lang` via
  `buildLlamaTtsArgs`. Decide whether `llamaTtsPath` becomes **required** in
  `config.js` at that point (it is optional in A3 so pre-rewrite configs keep
  loading) — likely yes, since A4 is when it's actually used; A6 then drops
  `llamaServerPath`/`port`. The runner's `pending()` exists for the A5
  busy/queue status.

## Next step

`TODO.md` → **Phase A4** (wire `tts/service.js` to the runner, delete
`tts/tts-client.js`, update `tts-service.test.js`). Work the phases in order,
**one session per step**, check items off in `TODO.md`, and update this file.
Do NOT re-litigate the locked decisions — they are in `docs/decisions.md`.