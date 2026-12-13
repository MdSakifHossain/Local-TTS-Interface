# Backend — Local TTS Interface

Bun backend for local TTS: HTTP API over one-shot llama.cpp `llama-tts`
generations (global FIFO queue), persisted audio library. CORS `*` on every
response. Requires Bun ≥ 1.2.3. Rules: root `AGENTS.md`.

## Run

```sh
bun run start        # API on 127.0.0.1:3100
bun run dev          # same, --watch
bun test             # 80 tests; no real llama-server/model needed
```

First run creates `config/models.json` from `config/models.example.json`.

## Configuration (`config/models.json`)

```json
{
  "server": { "host": "127.0.0.1", "port": 3100 },
  "llamaServerPath": "/usr/local/bin/llama-server",
  "llamaTtsPath": "~/Projects/Applications/llama.cpp/build/bin/llama-tts",
  "logsDir": "logs", "audioDir": "audio",
  "tts": { "timeoutMs": 120000, "titleMaxChars": 30 },
  "process": { "startupTimeoutMs": 90000, "shutdownGraceMs": 5000 },
  "models": [{
    "id": "example-kokoro", "displayName": "Kokoro (example)",
    "modelPath": "~/models/Kokoro-82M-F32.gguf",
    "mmprojPath": "~/models/mmproj-Kokoro-82M-F16.gguf",
    "port": 9940, "lang": null,
    "defaultVoice": "af_heart", "voices": ["af_heart", "am_michael"],
    "args": []
  }]
}
```

(This machine is CPU-only — never put `-ngl` in `args`; see
`docs/environment.md`.)

- `args` must be a string array — shell strings are rejected (argv-only spawn).
  Extra per-model flags ride here (e.g. Soprano's `--temp 0`).
- `voices` (optional): `speak` rejects unknown voices with a helpful 400.
  `defaultVoice` (optional): used when a request omits `voice`.
- `tts.titleMaxChars` (optional, default 30): target length for the derived
  audio record `title` (integer ≥ 1; see API section).
- `tts.timeoutMs` (default 120000) and `process.shutdownGraceMs` (default
  5000): the one-shot runner's knobs — generation timeout, and the SIGTERM →
  SIGKILL grace. The generation queue itself is unbounded by design
  (`docs/decisions.md` #2); there is no queue-depth knob.

**Schema v2 (Phase A rewrite, in progress):** `llamaTtsPath` (**required**
since A4; path to the one-shot `llama-tts` binary — every `speak` spawns it)
and per-model `mmprojPath` (spawned as `-mm`) / `lang` (spawned as
`--tts-lang`; only chatterbox needs `"en"`). `llamaServerPath` and per-model
`port` are still required until the old `llama-server` machinery is removed
(TODO.md A6). Kokoro needs both files: `-m model.gguf` **and** `-mm
mmproj.gguf`.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | `{status, version, uptimeSeconds}` |
| GET | `/api/models` | registry + voices |
| GET | `/api/models/:id` | one model |
| GET | `/api/models/:id/status` | `{busy, queue}` — is this model generating now; pipeline depth (running + waiting, all models) |
| POST | `/api/models/:id/speak` | `{text, voice?, lang?}` → 201 + audio record; 400 bad input; 502 spawn/exit failure; 504 timeout. Queued globally — one generation at a time |
| GET | `/api/audio` | library, newest first |
| GET | `/api/audio/:id` | stream the WAV |
| DELETE | `/api/audio/:id` | remove record + file |

```sh
curl -X POST http://127.0.0.1:3100/api/models/example-kokoro/speak \
  -H 'content-type: application/json' -d '{"text":"Hello"}' -o record.json
curl -o out.wav "http://127.0.0.1:3100$(jq -r .url record.json)"
```

Errors are JSON: 400/404/502/504 for expected failures; unexpected errors
return logged 500 without crashing. Audio persists in `audioDir` with an
`index.json` sidecar (survives restarts). Each record carries a `title`:
non-empty lines of the spoken text joined (trimmed, space-separated) until at
least `tts.titleMaxChars` chars (config, default 30) are collected, then
capped at that length with `…` when cut —
shown as the audio player title in the UI. Older records without it display a
static fallback.

## Lifecycle

One-shot generations (Phase A rewrite, `docs/decisions.md`): there is no
persistent model process and no start/stop endpoints. Every `speak` spawns
`llama-tts`, which loads the model, synthesizes, writes the WAV, and exits on
its own. A global FIFO queue serializes generations — one at a time,
unbounded wait. A generation exceeding `tts.timeoutMs` is killed (SIGTERM,
then SIGKILL after `process.shutdownGraceMs`). `/status` reports `{busy,
queue}` — there is no process state anymore. Backend shutdown just stops
serving; in-flight one-shot children finish and exit on their own.

## Testing & layout

`bun test`: 80 tests / 9 files, dummy fixtures in `tests/fixtures/` (dummy
llama-tts binary; legacy dummy llama-server); `e2e.test.js` wires all real
modules against the dummy llama-tts. Source: `src/index.js` (root),
`config.js`, `logger.js`, `errors.js`, `http/{server,routes,responses}.js`,
`models/{registry,llama-server,llama-tts}.js`,
`processes/{process-manager,runner}.js`, `tts/service.js`,
`audio/library.js`.

## Known limitations

- No streaming TTS; full WAV per request.
- No audio GC; fixed config ports; `llamaServerPath` global; no log rotation.
