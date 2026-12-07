# AGENTS.md — working rules

Read first, so any session can work without re-litigating settled decisions.

## Project

Local-first TTS manager: Bun backend managing llama.cpp `llama-server` processes
(model lifecycle, TTS via Kokoro-82M, audio serving, HTTP API) + a Vite/React
frontend in `frontend/`. See `HANDOFF.md` for current state, `backend/README.md`
for API docs.

## Hard constraints

- **Bun only, modern JS (ES modules), no TypeScript** (backend; frontend keeps
  `.ts/.tsx` filenames but see Frontend conventions). Zero runtime dependencies
  in `backend/package.json` — keep it that way.
- **Never build shell strings from user input.** Child processes only via argv
  arrays (validated at config load; plain strings rejected).
- **No silently swallowed errors.** Expected failures = `ApiError` with 400/404/
  409/502; unexpected errors hit the central 500 handler in `src/http/server.js`
  and are logged. Never crash the server.
- **Model-specific logic lives in config, not code.** Adding a TTS model = one
  JSON entry in `backend/config/models.json`, zero code changes.
- **Tests pass without a real model/llama-server** — dummy child processes in
  `tests/fixtures/`. New features get tests using the dummies.
- **Verify external APIs/CLI flags against official docs — never assume.**
- **Python is banned** (user has no Python knowledge; pure JS only).
- Work incrementally, smallest change that satisfies the request, read files
  before editing, explain architectural decisions rather than deciding silently.

## Workflow

- Before work: read this file, `HANDOFF.md`, `backend/README.md`, inspect
  relevant files, check `git status`/recent commits. Verify docs against code.
- After work: run `bun test`; update `HANDOFF.md` (state, decisions, next step)
  and `backend/README.md` (if API/config/behavior changed); update `TODO.md`
  (short, actionable task list — pending / in-progress; delete verified-done
  items); review diff; commit with a descriptive message.
- Git: root repo, branch `main`. Never commit secrets, real model config,
  generated audio, or ignored local data. Never discard user changes. Small
  meaningful commits; checkpoint before risky changes.
- Persistent context lives in the repo, not chat. Distinguish verified facts
  from assumptions. Update `HANDOFF.md` whenever a session ends with unfinished
  work or new discoveries.
- Don't add unrequested features or refactor unrelated code. Ask before
  significant architectural changes or new dependencies.

## Commands

```sh
export PATH="$HOME/.bun/bin:$PATH"   # bun is not on the non-login shell PATH

bun install                          # once, repo root (workspaces)
bun run dev                          # backend (:3100 --watch) + frontend (:5173)

cd backend && bun test               # 57 tests, no real model needed
cd backend && bun run start          # API on 127.0.0.1:3100

pkill -f "bun src/inde[x].js"        # stop backend (also SIGTERMs model children)

curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/start
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/speak \
     -H 'content-type: application/json' -d '{"text":"Hello","voice":"af_heart"}'
```

## Environment facts (machine-specific — verify if relevant)

- llama-server: `/home/sakif/Projects/Applications/llama.cpp/build/bin/llama-server`
  (1.1.0-dev, build 12976). **CPU-only — never add `-ngl`.**
- Kokoro weights (both needed; TTS models require the mmproj):
  `~/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666/`
  → `Kokoro-82M-F32.gguf` + `mmproj-Kokoro-82M-F16.gguf`.
  If the snapshot hash changes, fix `models.json`, not code.
- **Never touch ports 9931 / 46789** (user's own llama-router / Qwen server).
  Backend 3100, Kokoro 9940.

## Kokoro specifics (verified)

- Only the 28 American/British voices are configured; `speak` rejects others
  with 400. English only — non-English needs `raw_prompt` phonemes (out of
  scope, user declined). Don't "fix" this.
- `--tts-lang` `en-us`/`en-gb` maps to the API's optional `lang`.
- No voice cloning, no streaming. `speed` intentionally not exposed.
- Text >510 phonemes auto-split server-side. Model starts ~1 s; short
  synthesis ~1–2 s CPU.

## Frontend conventions (user-mandated)

Applies only to project-authored files in `frontend/src/` (`App.tsx`,
`main.tsx`, `components/theme-provider.tsx`, future project files):

- `.ts/.tsx` extensions but **pure JS/JSX code — no TS syntax** (no
  `interface`, `type`, annotations, generics, `as`), starting with
  `// @ts-nocheck` on line 1.
- **Bun/bunx only** for all frontend tooling — never npm/npx.
- **Never touch** scaffold/registry files: `src/components/ui/*`,
  `vite.config.ts`, `eslint.config.js`, tsconfigs, `src/lib/utils.ts`.

## Settled architectural decisions (rationale in HANDOFF.md)

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only — injection-proof by construction.
3. Readiness = polling llama-server `GET /health`, not "process spawned".
4. `ProcessManager` takes config directly (not via registry).
5. Log files via manual stream pumping (Bun `FileSink` isn't a `WritableStream`);
   writes serialized so stdout/stderr don't interleave.
6. Stale-exit protection in `onExit` (compare `status.process !== exitedProc`).
7. Fixed per-model ports from config; dynamic allocation deferred.
8. Audio library: `index.json` sidecar, random IDs, sanitized filenames
   (no path traversal).
9. CORS `*` on every response incl. OPTIONS preflight.

## Definition of done

1. `bun test` passes. 2. New endpoints documented in `backend/README.md`.
2. Live curl smoke test (happy + error paths) if HTTP/lifecycle changed.
3. Committed, clean tree. 5. `HANDOFF.md`/`TODO.md` updated. 6. Report changes,
   tests, limitations.
