# Settled decisions (rationale in HANDOFF history when relevant)

## Architecture

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only — injection-proof by construction.
3. Readiness = polling llama-server `GET /health`, not "process spawned".
4. `ProcessManager` takes config directly (not via registry).
5. Log files via manual stream pumping (Bun `FileSink` isn't a `WritableStream`);
   writes serialized so stdout/stderr don't interleave.
6. Stale-exit protection in `onExit` (compare `status.process !== exitedProc`).
7. Fixed per-model ports from config; dynamic allocation deferred.
8. Audio library: `index.json` sidecar, random IDs, sanitized filenames
   (no path traversal). Records carry a `title` derived in `tts/service.js`
   (non-empty lines joined until ≥`tts.titleMaxChars` chars — config, default 30 — then capped + `…`)); UI shows it as the
   audio player title, falling back to "Speech" for old records.
9. CORS `*` on every response incl. OPTIONS preflight.
10. Liveness indicator = `StatusDot` (`components/status-dot.tsx`): status-derived
    colors only (running = green + Tailwind `animate-ping`, stopped = amber static),
    no color props at call sites, `motion-reduce` respected, `aria-label`/`title`
    included. Details in `docs/frontend.md`.

## Scope (user-confirmed — don't revisit without asking)

- English only; the other 26 Kokoro voices deliberately not configured.
- No `speed`, no `raw_prompt`, no streaming in the API.
- No audio GC — delete via API is the cleanup story.
- Python banned; old voice-sample script + venv removed — don't reintroduce.
