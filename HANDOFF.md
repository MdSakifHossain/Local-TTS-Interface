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

**A6 done — the old llama-server machinery is gone. Phase A code is complete;
only the A7 docs sweep remains before Phase B (model onboarding).**

- Deleted: `processes/process-manager.js`, `models/llama-server.js`,
  `llama-server-args.test.js`, fixtures `dummy-server.js` +
  `crash-after-start.js`.
- Config (`config.js`): dropped `llamaServerPath`, per-model `port` (incl.
  duplicate/invalid-port validation), and `process.startupTimeoutMs`.
  `shutdownGraceMs` stays (the runner uses it); `server.port` validation
  stays. `validatePort` is now only used for `config.server.port`.
- `routes.js`: `port` dropped from `modelView` — model views are now
  `{id, displayName, voices, defaultVoice}`.
- `index.js` / `registry.js` needed **no changes** (A5 already unwired
  ProcessManager; the registry is field-agnostic).
- Tests: **73 pass** (was 80: −4 llama-server-args tests, −3 port tests).
  `routes.test.js` gained a `port`-undefined guard on the model view;
  config/registry fixtures no longer carry `port`.
- Local `config/models.json` (git-ignored) cleaned of the dead fields —
  extra fields would have been ignored anyway.
- Live smoke test (real Kokoro + real `llama-tts`): `/api/models` without
  `port`; speak → 201 + valid WAV (~1s, cache-warm — faster than A5's ~4s);
  400 (empty text, bad voice) / 404 (unknown model) paths; record deleted
  after; no temp-file leaks; backend stopped.
- Docs: `backend/README.md` fixed where it directly contradicted the code
  (config example, schema note, test/layout counts, limitations). The full
  docs sweep is **A7** — note `docs/decisions.md`'s status header still says
  "decided but not yet implemented" and `docs/environment.md` still calls
  llama-server "being retired"; both are A7 territory.

## Open items

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- The frontend still calls the removed start/stop endpoints (`api.ts`
  startModel/stopModel, `model-card.tsx` process-state UI) and reads `port`
  — stale until Phase C1, deferred by plan (backend-first). It doesn't crash;
  buttons just 404.

## Next step

`TODO.md` → **Phase A7** (docs: `backend/README.md` API pass,
`commands.md`, `environment.md`, `kokoro.md`, `constraints.md` if needed;
finalize `decisions.md` — flip its status header now that Phase A code has
landed). Work the phases in order, **one session per step**, check items off
in `TODO.md`, and update this file. Do NOT re-litigate the locked decisions —
they are in `docs/decisions.md`.