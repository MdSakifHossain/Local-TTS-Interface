# TODO.md

> **One session per step.** When a step is done, tick its `[x]` and update
> `HANDOFF.md` (current state + next step). Locked decisions live in
> `docs/decisions.md` — do not re-litigate them. Per-model specs (model file,
> mmproj, voice count, flags) are in `docs/model-backlog.md`; the exact proven
> commands are in `model-materials/<model>/command.sh`.

## Phase A — Engine rewrite (backend: one-shot llama-tts)

Retires the persistent `llama-server` model (start/stop, health-polling,
ports, `ProcessManager`). Every step keeps `bun test` green using dummy
fixtures — no real model needed.

- [x] **A1 — llama-tts argv builder.** New pure module (e.g.
      `src/models/llama-tts.js`): `(model, text, voice, lang, outputPath) → argv[]`.
      Mirror the per-model flags from `model-materials/*/command.sh` (see
      `docs/model-backlog.md`). Unit-test it (replaces the role of
      `llama-server-args.test.js`).
- [x] **A2 — one-shot runner + global queue.** New module (e.g.
      `src/processes/runner.js`): spawn `llama-tts`, enforce **exactly one**
      generation at a time via a global FIFO queue, timeout → SIGTERM then
      SIGKILL, write to a temp `.wav`, read the bytes, clean up. Add a
      dummy-binary fixture (replaces `process-manager.test.js` +
      `tts-client.test.js`).
- [x] **A3 — config schema v2 (additive).** Added `llamaTtsPath` (optional
      for now), per-model `mmprojPath` / `lang` (`args` already existed) to
      `config.js` + `models.example.json`; old fields (`llamaServerPath`,
      per-model `port`) still required/working. "Queue settings" = the
      runner's `tts.timeoutMs` + `process.shutdownGraceMs`, now validated as
      positive integers (previously unvalidated `Number()`); the queue itself
      is unbounded per `docs/decisions.md` #2 — no queue-depth knob.
      `config.test.js` updated (70 pass).
- [x] **A4 — wire service to the runner.** `tts/service.js` now calls
      `runner.run({ model, text, voice, lang })` (no more process-state
      409 — speaking works any time; requests queue globally). Voice/lang
      resolution: request value → model config (`defaultVoice` / `lang`).
      `tts/tts-client.js` deleted; `llamaTtsPath` is now **required** in
      `config.js`. `index.js` builds the runner (`tts.timeoutMs` +
      `process.shutdownGraceMs`). `tts-service.test.js` (+7 service tests)
      and `e2e.test.js` (rewired to the dummy llama-tts) updated; live
      Kokoro smoke test passed (201 + real WAV, 400/404 error paths,
      no temp-file leaks). 80 tests pass.
- [x] **A5 — routes.** Removed `POST /models/:id/start` + `/stop` (now
      generic 404s) and all `processManager` wiring from `routes.js` +
      `index.js`; model views no longer expose process state (`/speak` was
      already one-shot since A4). `GET /api/models/:id/status` now returns
      `{busy, queue}` — added `runner.current()` (model generating right
      now) next to `pending()` (pipeline depth). `routes.test.js` rewritten,
      `e2e.test.js` uses the real runner, +1 runner test. Live Kokoro smoke
      test: start/stop → 404, speak → 201 + WAV, `{busy:true, queue:1}`
      observed mid-generation. 80 tests pass.
- [x] **A6 — remove the old machinery.** Deleted `process-manager.js`,
      `llama-server.js`, `llama-server-args.test.js`, fixtures
      `dummy-server.js` + `crash-after-start.js`; config fields
      `llamaServerPath`, per-model `port` (+ duplicate/invalid-port
      validation), `process.startupTimeoutMs` (`shutdownGraceMs` stays —
      the runner uses it); `port` dropped from `modelView`. `index.js` /
      `registry.js` needed no changes (A5 already unwired ProcessManager).
      Local `models.json` cleaned. Live smoke test passed (models list
      without port, speak → 201 + WAV, 400/404 paths, no temp leaks).
      73 tests pass.
- [x] **A7 — docs.** `backend/README.md` API pass (fixed the config example:
      `"lang": null` would be rejected by `optionalString` — omit instead);
      `commands.md` verified accurate, no change; `environment.md` (llama-server
      now "present but unused", Kokoro 9940 port reservation retired);
      `kokoro.md` rewritten (54 voices per scope decision — supersedes the old
      28-voice note; no `--tts-lang` for Kokoro; the "510-phoneme auto-split"
      was llama-server-only — `llama-tts` has no chunking, verified in source;
      long-text behavior flagged for B1); `constraints.md` (409 → 504 in the
      expected-error list, llama-server → llama-tts); `decisions.md` status
      header flipped to "implemented".

## Phase B — Model onboarding (one model per session)

Config-only where possible. Each step: add the model to `models.json` (specs in
`docs/model-backlog.md`), run `bun test` (dummy), then a real `curl` smoke test
against the live model. Tick the model off in `model-backlog.md` when done.
Decide the quantization for that model as part of its step.

### Tier 1

- [x] **B1 — Kokoro-82M** (first: validates the new path on a known model).
      54 voices. Done: full 54-voice list in `models.json`, F32 quant (only
      one in the local cache — see `model-backlog.md`), live smoke test
      passed (201 + valid WAV, default + non-default voice, all 400/404
      paths), long-text behavior verified (no truncation; ~0.086 s/word CPU,
      120 s timeout ≈ 1400-word cap — see `docs/kokoro.md`).
- [x] **B2 — tiny-voca.** 2 voices (M2 / F2). Done: F32 quant (only one in
      the local cache — see `model-backlog.md`), live smoke test passed
      (201 + valid 24 kHz WAV for both voices, 400/404 error paths),
      long-text verified (linear, no truncation; ~90× realtime,
      vocoder-bound single pass — see `docs/tiny-voca.md`).
- [x] **B3 — Soprano-1.1-80M.** fixed voice; needs `--temp 0`. Done: F32
      quant (Q8_0 also cached — separate entry if ever wanted), fixed voice
      (no `voices`/`defaultVoice`; passing a voice is a verified no-op),
      `args: ["--temp", "0"]` (deterministic output), live smoke test passed
      (201 + valid 32 kHz WAV, 400/404/502 error paths), **hard text cap
      ~277 words** (502 beyond — pipeline limit, `-c` doesn't raise it),
      ~8× realtime, ~32 ms/word — see `docs/soprano.md`.
- [x] **B4 — LFM3-Audio-2B.** male / female; Q4_K_M pairs with a Q4_0 mmproj.
      Done: Q4_K_M quant (model 1.1 GB + `mmproj-…-Q4_0.gguf` 0.2 GB — the
      naming exception), voices `male`/`female` (default `male`), no special
      flags, live smoke test passed (201 + valid 24 kHz WAV for both voices,
      400/404 error paths incl. unknown voice), long-text verified (625 words
      → clean 201, ~0.03 s/word marginal, no hard cap — timeout is the guard;
      see `docs/lfm3.md`).

### Tier 2

- [x] **B5 — chatterbox.** `--tts-lang en`; default voice. Done: Q8_0 quant
      (BF16 also cached — separate entry if wanted; mmproj fixed F16), only
      model with config `lang: "en"`, fixed `default` voice (no `voices`
      list; unknown voice → llama-tts exit 1 → 502, unlike Soprano's no-op),
      live smoke test passed (201 + valid 24 kHz WAV, 404/400 error paths,
      `/status` busy/queue mid-generation). **Hard audio cap 512 frames ≈
      20.5 s** (llama.cpp `max_frames()`; longer text silently truncated —
      verified at 307 words). Deep per-model testing deferred to Phase C per
      user — see `docs/chatterbox.md`.
- [x] **B6 — ZONOS3-Mini.** 27 voices. Done: Q8_0 quant (BF16 also cached —
      separate entry if wanted; mmproj fixed F32), full 27-voice list in
      `models.json` (default `Savannah_en-American_F_1`), no special flags,
      live smoke test passed (201 + valid 44.1 kHz WAV for default + a
      non-English voice, 400/404 error paths incl. unknown voice, `/status`
      busy/queue mid-generation). Long text (1440 words) → 201 but only
      33.5 s of audio — suspected silent truncation like chatterbox; full
      per-model testing deferred to Phase C per user.

## Phase C — Frontend (deferred; backend first)

- [x] **C1 — drop the start/stop UI;** single "generate" action + a busy/queue
      indicator; wire it to the new `/speak`. Done: `startModel`/`stopModel`
      removed from `lib/api.ts` (replaced by `getModelStatus`); model cards are
      selectors now (click/Enter/Space, selected ring, first model default —
      responsive 2/3-col grid) with no start/stop buttons or state badge; one
      SpeakCard for the selected model: button "Generate" → "Synthesizing…" /
      "Queued…", `StatusDot` in its title (`generating`/`idle`, renamed from
      `running`/`stopped`), and an "N generations ahead in the queue" hint
      while queued; the 409 error branch is gone. `bun test` 73 pass; `tsc`
      + `vite build` clean (eslint unchanged at 17 pre-existing errors);
      headless-Chromium smoke test (6 cards render, default selection, no
      console errors) + live `/speak` 201, test record deleted after.

## Backlog (not scheduled)

- Audio GC / max-library-size policy.
- Startup config check that reports a missing model file clearly.
- API-side text-length guard — decided against a hardcoded word cap (the 504
  timeout is the guard; safe length is model-dependent). Revisit if the
  Phase C UI wants a counter/warning; then the shape is an optional
  per-model config field, not code.

## Completed

- Backend v0.3.0 + frontend v1 (OLD `llama-server` architecture — being
  replaced by Phase A / C). API history: `backend/README.md`.
