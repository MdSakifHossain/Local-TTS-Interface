# TODO.md

> **One session per step.** When a step is done, tick its `[x]` and update
> `HANDOFF.md` (current state + next step). Locked decisions live in
> `docs/decisions.md` — do not re-litigate them. Per-model specs (model file,
> mmproj, voice count, flags) are in `docs/model-backlog.md`; the exact proven
> commands are in `model-materials/<model>/command.sh`.

Nothing scheduled. Phases A–D (backend rewrite, model onboarding, frontend,
quant variants) are complete; history lives in git and `docs/`.

## Readiness checks — "is everything actually installed?" (Steps 1–2 done)

Goal: when the `llama-tts` binary or a model file is missing, the app tells
the user via the browser's `alert()` what's wrong and how to fix it. Decisions
are settled in `docs/decisions.md` ("Readiness checks") — don't re-litigate.

**Remaining tiny unknown (confirm at Step 3, don't block on it):** the exact
page URL the binary-missing alert should point to (default guess: the llama.cpp
build docs). Also note the download command's quant must match the configured
model file's quant — the app does not verify that.

### Steps (atomic — one per session)

- [x] **Step 1 — backend: detect + report.** New availability module
  (fs-stat `llamaTtsPath`, per-model `modelPath`/`mmprojPath`, same `~`
  expansion as `config.js`; missing = not exists or 0 bytes; no caching —
  re-check per request). Optional per-model config field for the download
  command (`llama serve -hf <repo>:<QUANT>` form; update `models.example.json`
  + `backend/README.md`). Expose per-model `available`/`missing`/download
  command in `/api/models` + `/api/models/:id`, and `llamaTts: {path, exists}`
  in `/api/health`. Startup warning log (never refuse to serve). Tests.
- [x] **Step 2 — backend: speak pre-flight.** Done: `createTtsService` takes
  an optional `config`; `speak` pre-flights the binary + model files and
  throws a descriptive ApiError **503** (missing paths + `downloadCommand` +
  config-path hint) before spawning. Voice validation still runs first
  (400). Wired in `index.js`; no-config callers skip the pre-flight.
  Tests + live curl smoke (503 + happy path).
- [ ] **Step 3 — frontend: `alert()` only, no toast system.** Model missing
  (detected at selection time and on speak error): alert saying the model is
  not found at the config path + copy/pasteable download command + "check the
  models.json path if needed" hint. Binary missing: alert pointing to the
  llama.cpp build page. Backend-unreachable alert already exists in `App.tsx`
  — leave it. Update `docs/frontend.md`.