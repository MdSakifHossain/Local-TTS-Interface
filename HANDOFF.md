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

**A2 done.** New module `backend/src/processes/runner.js` exports
`createRunner({ config, logger, tmpDir, timeoutMs, shutdownGraceMs,
buildCommand, env })` → `{ run, pending }`. `run({ model, text, voice, lang })`
queues on a global FIFO chain (exactly one child at a time), spawns
`llama-tts` via `buildLlamaTtsArgs`, writes a unique temp `.wav` under
`tmpDir`, returns `{ bytes, contentType: "audio/wav" }`, and always removes
the temp file. Timeout → SIGTERM → SIGKILL after `shutdownGraceMs`; errors
are `ApiError` (502 spawn/exit, 504 timeout) with a capped stderr tail.
Tested in `backend/tests/runner.test.js` against the new dummy-binary
fixture `backend/tests/fixtures/dummy-llama-tts.js` (executable, chosen by
prompt text: FAIL/CRASH/SLOW/STUBBORN/SLOW_OK-*). The obsolete
`process-manager.test.js` and `tts-client.test.js` were deleted per A2.
Full suite: 64 pass.

**Still live (untouched):** the old `llama-server` design (`process-manager.js`,
`tts-client.js`, service/routes wiring) stays until A4–A6; `backend/config/models.json`
still does not exist.

## Open items (decide during the relevant step)

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- A4 wiring notes: the runner currently takes `timeoutMs` (default 120s) and
  `shutdownGraceMs` (default 5s) as constructor options — A3/A4 should feed
  them from config (`tts.timeoutMs`, `process.shutdownGraceMs`) and add
  `llamaTtsPath`. The runner's `pending()` exists for the A5 busy/queue status.

## Next step

`TODO.md` → **Phase A3** (config schema v2, additive: `llamaTtsPath`,
per-model `mmprojPath`/`args`/`lang`, queue + timeout settings). Work the
phases in order, **one session per step**, check items off in `TODO.md`, and
update this file. Do NOT re-litigate the locked decisions — they are in
`docs/decisions.md`.