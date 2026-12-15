# Settled decisions (rationale in HANDOFF history when relevant)

> **Status:** the "Architecture rewrite" decisions below are **implemented**
> — the code is now the one-shot `llama-tts` design and matches these
> decisions. All phases (A: rewrite, B: model onboarding, C: frontend,
> D: quant variants) are complete.

## Architecture rewrite (decided 2026-12-12, implemented in Phase A)

1. **Engine = one-shot `llama-tts`, not persistent `llama-server`.** Each
   generation spawns `llama-tts`, which loads the model, synthesizes, writes a
   WAV, and exits. Rationale: it is the only path that works for all six models
   (chatterbox-multilingual's classifier-free guidance is llama-tts-only per
   llama.cpp's `docs/multimodal/tts.md`); it frees RAM between generations; and
   it eliminates ports, health-polling, and the process lifecycle state machine.
2. **One global FIFO queue — exactly one generation at a time.** Requests wait
   their turn. Unbounded queue + generous timeout for now; a 429 past a queue
   depth is a possible later addition.
3. **Start/stop endpoints removed.** There is no "model running" state anymore.
   `POST /models/:id/speak` = spawn → generate → save → respond. Model status
   is effectively idle/busy only.
4. **Per-model `lang` + flags come from config, mirroring `model-materials/*/command.sh`.**
   Only chatterbox passes `--tts-lang en`; the others pass no lang. Soprano
   needs `--temp 0`. LFM3's Q4_K_M pairs with a Q4_0 mmproj. All model-specific
   behavior stays in config (constraint: "model-specific logic lives in
   config, not code").
5. **Config schema:** `llamaTtsPath` replaces `llamaServerPath`; `port` is
   dropped; per-model `mmprojPath` / `args` / `lang` are added. No migration
   needed — `models.json` does not exist yet.
6. **Rollout in tiers, one model per session.** Tier 1 = Kokoro-82M, tiny-voca,
   Soprano-1.1-80M, LFM3-Audio-2B (Kokoro first, to validate the new path on a
   known model); Tier 2 = chatterbox, ZONOS3-Mini. Backend first; frontend is a
   later phase (Phase C).

## Scope (user-confirmed 2026-12-12 — don't revisit without asking)

- **English-only, and that is final.** English is the priority; no other
  languages, no language-selection feature.
- **Expose each model's FULL voice list.** The user verified every voice speaks
  perfect English regardless of its name's language hint (`*_hi_*`, `*_te_*`,
  `zf_*`, etc.), so there is no language filtering. This **supersedes** the old
  "the other 26 Kokoro voices deliberately not configured."
- No `speed`, no `raw_prompt`, no streaming in the API.
- No audio GC — delete via API is the cleanup story.
- No hardcoded API-side text-length cap — the 504 timeout is the guard; safe
  length is model-dependent. Revisit only if the UI wants a counter/warning
  (then: optional per-model config field, not code).
- Python banned — don't reintroduce. (The bash voice-sample scripts under
  `model-materials/` are the user's reference material for per-model flags; they are fine
  and must not be deleted.)

## Superseded decisions (old llama-server architecture)

Retired by the rewrite above; kept here so the history is clear:

- ~~Readiness = polling llama-server `GET /health`, not "process spawned".~~
  → one-shot: readiness = process exit code.
- ~~`ProcessManager` takes config directly (not via registry).~~ → replaced by a
  one-shot runner + global queue.
- ~~Log files via manual stream pumping (serialized stdout/stderr).~~ →
  per-invocation stderr capture for diagnostics instead.
- ~~Stale-exit protection in `onExit`.~~ → not needed; the queue serializes.
- ~~Fixed per-model ports from config; dynamic allocation deferred.~~ → no ports
  at all.

## Still-valid decisions (unchanged by the rewrite)

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only — injection-proof by construction.
3. Audio library: `index.json` sidecar, random IDs, sanitized filenames (no
   path traversal). Records carry a `title` derived in `tts/service.js`
   (non-empty lines joined until ≥ `tts.titleMaxChars` chars — config, default
   30 — then capped + `…`); UI shows it as the audio player title, falling back
   to "Speech" for old records.
4. CORS `*` on every response incl. OPTIONS preflight.
5. Liveness indicator = `StatusDot` (`components/status-dot.tsx`):
   status-derived colors only, no color props at call sites, `motion-reduce`
   respected, `aria-label`/`title` included. Details in `docs/frontend.md`.
   Adapted in C1 to the one-shot world: statuses are `generating` (green +
   Tailwind `animate-ping`) / `idle` (amber static), rendered in the Speak card
   from the selected model's `/status` — model cards are plain selectors now.