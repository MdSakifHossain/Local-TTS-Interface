# Backend — Local TTS Interface

Bun backend managing llama.cpp `llama-server` processes: HTTP API, model
lifecycle, TTS synthesis, persisted audio library. CORS `*` on every
response. Requires Bun ≥ 1.2.3. Rules: root `AGENTS.md`.

## Run

```sh
bun run start        # API on 127.0.0.1:3100
bun run dev          # same, --watch
bun test             # 68 tests; no real llama-server/model needed
```

First run creates `config/models.json` from `config/models.example.json`.

## Configuration (`config/models.json`)

```json
{
  "server": { "host": "127.0.0.1", "port": 3100 },
  "llamaServerPath": "/usr/local/bin/llama-server",
  "logsDir": "logs", "audioDir": "audio",
  "tts": { "timeoutMs": 120000, "titleMaxChars": 30 },
  "process": { "startupTimeoutMs": 90000, "shutdownGraceMs": 5000 },
  "models": [{
    "id": "example-kokoro", "displayName": "Kokoro (example)",
    "modelPath": "~/models/kokoro-Q8.gguf", "port": 9940,
    "defaultVoice": "af_heart", "voices": ["af_heart", "am_michael"],
    "args": ["-mm", "~/models/mmproj-kokoro.gguf", "--tts-voice", "af_heart"]
  }]
}
```

- `args` must be a string array — shell strings are rejected (argv-only spawn).
- Per-model flags pass straight to `llama-server` (e.g. `--tts-voice`, `--tts-lang`).
- `voices` (optional): `speak` rejects unknown voices with a helpful 400.
  `defaultVoice` (optional): used when a request omits `voice`.
- Kokoro needs both files: `-m model.gguf` **and** `-mm mmproj.gguf`.
- `tts.titleMaxChars` (optional, default 30): target length for the derived
  audio record `title` (integer ≥ 1; see API section).

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | `{status, version, uptimeSeconds}` |
| GET | `/api/models` | registry + voices + process state |
| GET | `/api/models/:id` | one model |
| GET | `/api/models/:id/status` | process state + pid |
| POST | `/api/models/:id/start` | blocking until healthy; 409 if running |
| POST | `/api/models/:id/stop` | SIGTERM → SIGKILL after grace |
| POST | `/api/models/:id/speak` | `{text, voice?, lang?}` → 201 + audio record; 400 bad input; 409 not running |
| GET | `/api/audio` | library, newest first |
| GET | `/api/audio/:id` | stream the WAV |
| DELETE | `/api/audio/:id` | remove record + file |

```sh
curl -X POST http://127.0.0.1:3100/api/models/example-kokoro/speak \
  -H 'content-type: application/json' -d '{"text":"Hello"}' -o record.json
curl -o out.wav "http://127.0.0.1:3100$(jq -r .url record.json)"
```

Errors are JSON: 400/404/409/502 for expected failures; unexpected errors
return logged 500 without crashing. Audio persists in `audioDir` with an
`index.json` sidecar (survives restarts). Each record carries a `title`:
non-empty lines of the spoken text joined (trimmed, space-separated) until at
least `tts.titleMaxChars` chars (config, default 30) are collected, then
capped at that length with `…` when cut —
shown as the audio player title in the UI. Older records without it display a
static fallback.

## Lifecycle

`stopped → starting → running → stopping → stopped`, plus `failed`.
Readiness = polling the child's `GET /health` (a spawned process isn't a
usable server). Crashes detected via `onExit` (stale exits ignored); start is
double-spawn-guarded; child logs stream to `logs/<model-id>.log`; backend
shutdown SIGTERMs all children first.

## Testing & layout

`bun test`: 68 tests / 9 files, dummy fixtures in `tests/fixtures/` (health,
/tts, crashes, hangs); `e2e.test.js` wires all real modules against a dummy.
Source: `src/index.js` (root), `config.js`, `logger.js`, `errors.js`,
`http/{server,routes,responses}.js`, `models/{registry,llama-server}.js`,
`processes/process-manager.js`, `tts/{tts-client,service}.js`,
`audio/library.js`.

## Known limitations

- `POST /start` blocks (no async 202 + polling).
- No streaming TTS; full WAV per request.
- No audio GC; fixed config ports; `llamaServerPath` global; no log rotation.
