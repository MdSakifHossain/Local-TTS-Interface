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

**A5 done (routes: legacy start/stop removed; busy/queue status live).**

- `routes.js`: `createRoutes({ registry, runner, ttsService, audioLibrary })`
  — no `processManager`. Start/stop endpoints deleted (POSTs to them hit the
  catch-all 404). `/api/models/:id/status` → `{ model, busy, queue }`:
  `busy` = this model generating right now, `queue` = runner pipeline depth
  (running + waiting, all models). Model views no longer carry `process`
  (`port` still exposed — it dies with A6's config-field removal).
- `runner.js`: added `current()` (id of the model generating now, else null)
  next to `pending()` — backs the busy flag. Generation itself unchanged.
- `index.js`: ProcessManager construction and `stopAll()` on shutdown are
  gone; shutdown is just `server.stop()` + exit (one-shot children finish
  and exit on their own; a request in flight at shutdown loses its response
  — accepted, children don't leak).
- Tests: **80 pass**. `routes.test.js` rewritten (fake processManager and
  the 409-not-running path gone; added a start/stop-are-gone 404 guard);
  `e2e.test.js` wires the real runner; new runner test for `current()`.
- Live smoke test (real Kokoro + real `llama-tts`): start/stop → 404;
  speak → 201 + valid WAV (~4s CPU); `{busy:true, queue:1}` observed
  mid-generation, `{busy:false, queue:0}` after. Smoke-test audio records
  deleted afterwards; backend stopped.
- Docs touched: `backend/README.md` (API table, lifecycle, errors — 409
  dropped), `docs/commands.md` (dropped the `/start` curl). The rest of the
  docs sweep is A7.

## Open items

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- A6 scope reminder: delete `processes/process-manager.js`,
  `models/llama-server.js`, `llama-server-args.test.js`, fixtures
  `dummy-server.js` + `crash-after-start.js`; drop config fields
  `llamaServerPath` + per-model `port` (and `process.startupTimeoutMs` —
  dead once ProcessManager is gone; `shutdownGraceMs` stays, the runner
  uses it); update `config.js`, `models.example.json`, `registry.js`, and
  drop `port` from `modelView` in `routes.js`.
- The frontend still calls the removed endpoints (`api.ts` startModel/
  stopModel, `model-card.tsx` process-state UI) — stale until Phase C1,
  which is deferred by plan (backend-first). It doesn't crash (optional
  chaining), buttons will just 404.

## Next step

`TODO.md` → **Phase A6** (remove the old machinery). Work the phases in
order, **one session per step**, check items off in `TODO.md`, and update
this file. Do NOT re-litigate the locked decisions — they are in
`docs/decisions.md`.