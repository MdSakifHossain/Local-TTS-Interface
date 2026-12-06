# AGENT.md — working rules for this project

Read this first. It exists so any agent (or human) can work on this repo in a
fresh session without breaking anything or re-litigating settled decisions.

## What this project is

A **local-first TTS manager**: a Bun backend that manages llama.cpp
`llama-server` processes, synthesizes speech from TTS models (currently
Kokoro-82M), serves generated audio, and exposes an HTTP API for a browser
frontend (frontend not built yet).

## Hard constraints (do not violate)

- **Runtime: Bun only. Language: modern JavaScript (ES modules). No TypeScript.**
- **No frameworks, no unnecessary dependencies.** Prefer built-in Bun APIs
  (`Bun.serve`, `Bun.spawn`, `Bun.file`). `package.json` currently has zero
  runtime dependencies — keep it that way unless there is a strong reason.
- **Never build shell command strings from user input.** Child processes are
  spawned only via argv arrays; `args` must be an array of strings (validated
  at config load — plain strings are rejected). This is what makes shell
  injection structurally impossible.
- **No silently swallowed errors.** Expected failures are `ApiError` with a
  proper HTTP status (400/404/409/502); unexpected errors bubble to the
  central 500 handler in `src/http/server.js` and get logged. Never crash the
  server, never return a bare 500 with no log line.
- **Model-specific logic lives in config, not code.** Adding a TTS model must
  be a single JSON entry in `backend/config/models.json` — zero code changes.
  This was validated by plugging Kokoro in without editing any source file.
- **Tests must pass without a real model or llama-server.** Dummy child
  processes in `tests/fixtures/` mimic health/`/tts` endpoints, crashes, and
  hangs. If you add a feature, add a test that runs with the dummies.
- **Verify external APIs/CLI flags against current official docs — never
  assume.** (llama.cpp flags were verified against its
  `tools/server/README.md` and `docs/multimodal/tts.md`.)
- **Work incrementally; explain architectural decisions, don't decide
  silently.** Prefer the smallest change that satisfies the request. Read
  files before editing.

## Project layout

```
Local-TTS-Interface/
├── AGENT.md            # this file — rules
├── HANDOFF.md          # session handoff — current state & next steps
├── .gitignore
└── backend/
    ├── package.json    # version tracks the API version (currently 0.3.0)
    ├── README.md       # user-facing docs: config, API table, lifecycle
    ├── config/
    │   ├── models.example.json   # template, committed
    │   └── models.json           # real config, GITIGNORED, created on first run
    ├── src/
    │   ├── index.js              # composition root + graceful shutdown
    │   ├── config.js             # load/validate config (fail fast)
    │   ├── logger.js
    │   ├── errors.js             # ApiError
    │   ├── http/{server,routes,responses}.js
    │   ├── models/{registry,llama-server}.js
    │   ├── processes/process-manager.js
    │   ├── tts/{tts-client,service}.js
    │   └── audio/library.js      # persisted index.json sidecar
    └── tests/                    # 57 tests, 8 files, bun:test
```

## Commands

```sh
export PATH="$HOME/.bun/bin:$PATH"   # bun is NOT on the non-login shell PATH

cd backend
bun test                                        # full suite (no model needed)
bun run start                                   # HTTP API on 127.0.0.1:3100
bun src/index.js                                # same thing (foreground)
```

Stop the backend (this also SIGTERMs model children via the shutdown hook):

```sh
pkill -f "bun src/inde[x].js"    # note the [x]: a plain pattern
                                 # also matches the killing shell's own
                                 # command line and kills your session
```

Start/stop the model and talk to the API:

```sh
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/start
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/speak \
     -H 'content-type: application/json' -d '{"text":"Hello","voice":"af_heart"}'
curl http://127.0.0.1:3100/api/models          # voices, default, process state
```

## Environment facts (this machine)

- llama-server binary: `/home/sakif/Projects/Applications/llama.cpp/build/bin/llama-server`
  (version 1.1.0-dev, build 12976). **CPU-only build — never add `-ngl` flags.**
- Kokoro weights (both required, TTS models need the multimodal projector):
  - `~/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666/Kokoro-82M-F32.gguf`
  - same dir: `mmproj-Kokoro-82M-F16.gguf`
  - If the HF snapshot hash changes (repo re-downloaded at a new revision),
    the config paths break — fix `models.json`, not the code.
- **Ports to leave alone:** 9931 (user-run llama-router) and 46789 (user-run
  Qwen llama-server). Backend uses 3100; Kokoro uses 9940 (both from config).
- Git: repo root is the project root, branch `main`, user
  `MdSakifHossain <sakif015sakif@gmail.com>`.

## Kokoro specifics (verified, don't re-derive)

- 54 voices exist, but **only the 28 American/British ones are configured** —
  the user only wants English. `config/models.json` `voices` is the source of
  truth; `speak` rejects anything else with a 400.
- Kokoro has a text→phonemes step for **English only**. Non-English voices
  require pre-computed phonemes (`raw_prompt`) and are out of scope for now.
  Do not "fix" this by re-enabling them.
- `--tts-lang` accepts `en-us`/`en-gb`; the API's optional `lang` field maps
  to it. Voice prefix encodes language (`a`/`b` = English variants).
- No voice cloning, no streaming. `speed` exists upstream but is intentionally
  not exposed. Text >510 phonemes is auto-split by the server.
- Model starts in ~1 s; synthesis of a short sentence takes ~1–2 s on CPU.

## Architectural decisions (settled — see HANDOFF.md for rationale)

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only (no shell strings) — injection-proof by construction.
3. Readiness = polling llama-server's `GET /health`, not "process spawned".
4. `ProcessManager` takes config directly (not hung off the registry).
5. Log files via manual stream pumping (Bun `FileSink` is not a
   `WritableStream`; `pipeTo` throws). Writes are serialized so
   stdout/stderr don't interleave.
6. Stale-exit protection in `onExit` (compare `status.process !== exitedProc`)
   — an old process's exit event once corrupted a new process's state.
7. Fixed per-model ports from config; dynamic allocation deferred.
8. Audio library with `index.json` sidecar; random IDs, sanitized filenames
   (no path traversal possible).
9. CORS `*` on every response (incl. OPTIONS preflight) for the future
   browser frontend.

## Definition of done for any change

1. `bun test` — 57+ tests, 0 failures (add tests for new behavior).
2. New endpoints documented in `backend/README.md` (API table + example).
3. Live smoke test if the change touches HTTP/lifecycle: start backend,
   hit the happy path **and** the error paths with curl.
4. Commit with a descriptive message; keep the working tree clean.
5. Update `HANDOFF.md` if state, scope, or next steps changed.