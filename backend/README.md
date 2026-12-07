# Local TTS Interface — Backend

Bun-based backend for managing local TTS models via llama.cpp `llama-server`
processes. HTTP API, configuration, model registry, process lifecycle, speech
generation, and a persisted audio library. CORS is enabled on every response
so a browser frontend can call the API directly.

## Requirements

- Bun ≥ 1.2.3 (developed and tested on 1.4.5)
- `llama-server` from [llama.cpp](https://github.com/ggml-org/llama.cpp) (only needed to run real models; tests use dummy child processes)

## Run

```sh
bun install          # no dependencies, but creates the lockfile
bun run start        # starts the HTTP API on 127.0.0.1:3100
bun run dev          # same as start, with --watch reload
bun test             # runs the test suite (no llama-server required)
```

From the repo root, `bun run dev` starts this backend **and** the frontend
dev server together (bun workspaces, root `package.json`).

On first run, `config/models.json` is created from `config/models.example.json`.
Edit it to point at your llama-server binary and GGUF models.

## Configuration (`config/models.json`)

```json
{
    "server": { "host": "127.0.0.1", "port": 3100 },
    "llamaServerPath": "/usr/local/bin/llama-server",
    "logsDir": "logs",
    "audioDir": "audio",
    "tts": { "timeoutMs": 120000 },
    "process": { "startupTimeoutMs": 90000, "shutdownGraceMs": 5000 },
    "models": [
        {
            "id": "example-kokoro",
            "displayName": "Kokoro (example)",
            "modelPath": "~/models/kokoro-Q8.gguf",
            "port": 9940,
            "defaultVoice": "af_heart",
            "voices": ["af_heart", "am_michael", "bf_emma"],
            "args": ["-mm", "~/models/mmproj-kokoro.gguf", "--tts-voice", "af_heart"]
        }
    ]
}
```

- `models[].args` **must** be an array of strings. Shell command strings are
  rejected at validation; processes are only ever spawned via argv arrays.
- Per-model flags are passed straight to `llama-server` (see its README for
  available flags, e.g. `--tts-voice`, `--tts-lang`).
- `models[].voices` (optional) declares the voices the model ships; `speak`
  rejects unknown voices with a helpful 400 instead of an upstream error.
  `models[].defaultVoice` (optional) is used when a request omits `voice`.
- Kokoro TTS models need **both** files: `-m <model.gguf>` and
  `-mm <mmproj.gguf>` (the multimodal projector).

## HTTP API

| Method | Path                     | Description                                                                                            |
| ------ | ------------------------ | ------------------------------------------------------------------------------------------------------ |
| GET    | `/api/health`            | `{ status, version, uptimeSeconds }`                                                                   |
| GET    | `/api/models`            | Registry listing (incl. `voices`, `defaultVoice`) + process state                                      |
| GET    | `/api/models/:id`        | One model's view (same shape as a list entry)                                                          |
| GET    | `/api/models/:id/status` | Process state for one model                                                                            |
| POST   | `/api/models/:id/start`  | Spawn + wait until healthy (blocking; 409 if running)                                                  |
| POST   | `/api/models/:id/stop`   | SIGTERM/SIGKILL the model process                                                                      |
| POST   | `/api/models/:id/speak`  | `{ "text": "...", "voice"?: "...", "lang"?: "..." }` → synthesizes, stores, returns audio record (201) |
| GET    | `/api/audio`             | List generated audio files                                                                             |
| GET    | `/api/audio/:id`         | Serve an audio file (its `contentType`)                                                                |
| DELETE | `/api/audio/:id`         | Delete an audio file and its record                                                                    |

Example generation round-trip:

```sh
curl -X POST http://127.0.0.1:3100/api/models/example-kokoro/start
curl -X POST http://127.0.0.1:3100/api/models/example-kokoro/speak \
    -H 'content-type: application/json' -d '{"text":"Hello world"}' -o record.json
curl -o out.wav "http://127.0.0.1:3100$(jq -r .url record.json)"
```

Errors are JSON: expected failures carry meaningful statuses (400 bad input,
404 unknown model/audio, 409 wrong process state, 502 llama-server failure).
Unexpected errors return JSON 500 and are logged; they never crash the server.
Every response (including errors and CORS preflights) carries CORS headers.

Generated audio is stored in `audioDir` (default `audio/`) with an `index.json`
sidecar, so files and their metadata survive backend restarts.

## Module layout

```
src/
├── index.js                  # composition root + graceful shutdown
├── config.js                 # load/validate config/models.json (fail fast)
├── logger.js                 # minimal leveled logger (LOG_LEVEL env)
├── http/
│   ├── server.js             # Bun.serve() creation, 404/500 handling
│   ├── routes.js             # route table (HTTP ⇄ service calls only)
│   └── responses.js          # JSON response helpers
├── models/
│   ├── registry.js           # model lookup (source of truth: config)
│   └── llama-server.js       # pure argv builder for llama-server
├── processes/
│   └── process-manager.js    # spawn/stop/observe child processes
├── tts/
│   ├── tts-client.js         # HTTP client for a running llama-server (/tts)
│   └── service.js            # orchestration: state check -> synthesize -> store
├── audio/
│   └── library.js            # generated-file store with persisted index
└── errors.js                 # ApiError (expected, user-facing failures)
```

## Process lifecycle

States: `stopped → starting → running → stopping → stopped`, plus `failed`.

- **Start** is guarded against double-spawn; child stdout/stderr are streamed
  to `logs/<model-id>.log`.
- **Readiness** is confirmed by polling the child's `GET /health` (llama-server
  exposes a public health endpoint) until the startup timeout, since a spawned
  process is not a usable server.
- **Crashes** are detected via the spawn `onExit` callback (stale exits from
  older process instances are ignored); exit code and signal are recorded.
- **Stop** sends SIGTERM and escalates to SIGKILL after `shutdownGraceMs`.
- **Shutdown**: SIGINT/SIGTERM to the backend stops all children first.

## Testing

`bun test` runs 57 tests across 8 files with **no real llama-server or model
required**: dummy Bun scripts (`tests/fixtures/`) mimic a server's health and
`/tts` endpoints, crashes, hangs, and upstream errors. An end-to-end test wires
all real modules together (HTTP → routes → tts service → process manager →
dummy llama-server) and verifies the full start → speak → serve → stop flow.

## Known limitations

- `POST /start` blocks until the model is healthy (up to `startupTimeoutMs`);
  there is no async 202 + polling yet.
- No streaming TTS (`/tts` `stream: true` is not used); full WAV per request.
- Audio files are never garbage-collected; delete via the API.
- One process per model on a fixed, config-declared port; no dynamic port allocation.
- `llamaServerPath` is global, not per-model.
- Log files accumulate; no rotation.
