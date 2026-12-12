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

**A4 done (service wired to the one-shot runner).**

- `tts/service.js`: `createTtsService({ runner, audioLibrary, titleMaxChars })`
  — calls `runner.run({ model, text, voice, lang })`. The old "model not
  running" 409 is gone (decisions #1/#3): speak works any time, the runner's
  FIFO queue serializes. Voice resolution: request → `model.defaultVoice`;
  lang: request → `model.lang` (config-driven per decisions #4).
- `tts/tts-client.js` deleted. `index.js` builds the runner from
  `config.tts.timeoutMs` + `config.process.shutdownGraceMs`.
- `config.js`: `llamaTtsPath` is now **required** (the decided A4 open item —
  it's actually used now). `llamaServerPath`/`port` still required until A6.
- `models.example.json` + README: dropped `-ngl 99` from the example (this
  machine is CPU-only per `docs/environment.md` — never use `-ngl`).
- Tests: **80 pass** (+7 tts-service tests, +1 config test; `e2e.test.js`
  rewired to the dummy llama-tts — the legacy start/stop e2e coverage is gone,
  `routes.test.js` still covers the legacy routes until A5).
- Live smoke test with the real Kokoro model + real `llama-tts` binary:
  speak → 201 + valid 24kHz WAV; unknown voice 400, unknown model 404, empty
  text 400; no temp `.wav` leaks. A working `backend/config/models.json`
  (git-ignored) with the real Kokoro paths now exists on disk — B1 can build
  on it (add the full 54-voice list, pick the quant).

## Open items

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- A5 will remove the start/stop endpoints + `processManager` from routes and
  `index.js`; the runner's `pending()` exists for the busy/queue status.
  `routes.test.js`'s legacy lifecycle tests and the fake-processManager
  plumbing go with them.

## Next step

`TODO.md` → **Phase A5** (routes: remove start/stop, adapt `/speak` to the
one-shot flow, busy/queue status if useful, update `routes.test.js`). Work the
phases in order, **one session per step**, check items off in `TODO.md`, and
update this file. Do NOT re-litigate the locked decisions — they are in
`docs/decisions.md`.