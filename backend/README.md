# Backend — Local TTS Interface

Bun backend for local TTS: HTTP API over one-shot llama.cpp `llama-tts`
generations (global FIFO queue), persisted audio library. CORS `*` on every
response. Requires Bun ≥ 1.2.3. Rules: root `AGENTS.md`.

## Run

```sh
bun run start        # API on 127.0.0.1:3100
bun run dev          # same, --watch
bun test             # 138 tests; no real model needed
```

First run creates `config/models.json` from `config/models.example.json`.

**Port fallback:** if the configured port (default 3100) is already taken,
the backend doesn't crash — it binds the next free port (3101, 3102, … up
to 10 attempts) and logs which one it got. Note the frontend's dev proxy
(`frontend/vite.config.ts`) targets 3100, so if the backend falls back you
must update the proxy target to match the logged port.

## Configuration (`config/models.json`)

```json
{
  "server": { "host": "127.0.0.1", "port": 3100 },
  "llamaTtsPath": "~/Applications/llama.cpp/build/bin/llama-tts",
  "logsDir": "logs", "audioDir": "audio", "voicesDir": "voices",
  "tts": { "timeoutMs": 120000, "titleMaxChars": 30 },
  "process": { "shutdownGraceMs": 5000 },
  "models": [{
    "id": "example-kokoro", "displayName": "Kokoro (example)",
    "modelPath": "~/models/Kokoro-82M-F32.gguf",
    "mmprojPath": "~/models/mmproj-Kokoro-82M-F16.gguf",
    "downloadCommand": "llama serve -hf ggml-org/Kokoro-82M-GGUF:F32",
    "defaultVoice": "af_heart", "voices": ["af_heart", "am_michael"],
    "args": []
  }]
}
```

(This machine is CPU-only — never put `-ngl` in `args`; see
`docs/environment.md`.)

- `args` must be a string array — shell strings are rejected (argv-only spawn).
  Extra per-model flags ride here (e.g. Soprano's `--temp 0`).
- `lang` (optional, omit if unset — explicit `null` is rejected): spawned as
  `--tts-lang`; only chatterbox needs `"en"`.
- `downloadCommand` (optional): copy-pasteable command that fetches the
  model's files, e.g. `llama serve -hf ggml-org/chatterbox-GGUF:Q8_0`.
  Display-only — the backend never executes it, and the quant is not
  verified against `modelPath`. Surfaced in `/api/models` for the UI's
  "model missing" alert (`docs/decisions.md` "Readiness checks").
- `voices` (optional): `speak` rejects unknown voices with a helpful 400.
  `defaultVoice` (optional): used when a request omits `voice`.
- `voiceCloning` (optional, default false; must be a boolean): the model
  supports reference-clip cloning via `--tts-speaker-file` (chatterbox and
  ZONOS3 only). Exposed in `/api/models` so the UI shows the upload/cloned
  voice flow only for capable models; `speak` refuses cloned voices for
  models without it. In `speak`, a `voice` that matches a voice-library id
  (see `/api/voices`) selects cloned mode: the clip is spawned as
  `--tts-speaker-file` and `--tts-voice` is omitted (the engine exits 1
  when both are given). A missing clip file → 400.
- `voicesDir` (optional, default `voices`, `~` expanded like `audioDir`):
  storage directory for the voice library (uploaded reference clips).
- `tts.titleMaxChars` (optional, default 30): target length for the derived
  audio record `title` (integer ≥ 1; see API section).
- `tts.timeoutMs` (default 120000) and `process.shutdownGraceMs` (default
  5000): the one-shot runner's knobs — generation timeout, and the SIGTERM →
  SIGKILL grace. The generation queue itself is unbounded by design
  (`docs/decisions.md` #2); there is no queue-depth knob.

**Schema v2 (Phase A rewrite):** `llamaTtsPath` (**required**; path to the
one-shot `llama-tts` binary — every `speak` spawns it) and per-model
`mmprojPath` (spawned as `-mm`) / `lang` (spawned as `--tts-lang`; only
chatterbox needs `"en"`). The old `llama-server` fields (`llamaServerPath`,
per-model `port`, `process.startupTimeoutMs`) are gone. Kokoro needs both
files: `-m model.gguf` **and** `-mm mmproj.gguf`.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | `{status, version, uptimeSeconds, llamaTtsPath, llamaTts: {path, exists}}` |
| GET | `/api/models` | registry + voices + `voiceCloning` + spawn fields (`modelPath`, `mmprojPath`, `lang`, `args` — for the UI's command preview) + readiness (`available`, `missing`, `downloadCommand`) |
| GET | `/api/models/:id` | one model |
| GET | `/api/models/:id/status` | `{busy, queue}` — is this model generating now; pipeline depth (running + waiting, all models) |
| POST | `/api/models/:id/speak` | `{text, voice?, lang?}` → 201 + audio record (the record carries the spoken `text`); `voice` may be a voice-library id (cloned mode, requires `voiceCloning`) or a plain voice name; 400 bad input (incl. cloned voice on a non-cloning model, missing clip file); 503 missing binary/model file (pre-flight); 502 spawn/exit failure; 504 timeout. Queued globally — one generation at a time |
| GET | `/api/audio` | library, newest first |
| DELETE | `/api/audio` | clear the library — remove every record + file |
| GET | `/api/audio/:id` | stream the WAV; `?format=mp3` converts on demand (see "MP3 download" below) |
| DELETE | `/api/audio/:id` | remove record + file |
| GET | `/api/voices` | voice library (uploaded cloning clips), newest first |
| POST | `/api/voices` | multipart `name` + `file` (wav/mp3 only, 25 MB cap) → 201 + voice record; 400 bad input; 409 duplicate name; 413 over the cap |
| PATCH | `/api/voices/:id` | rename — JSON `{name}` → 200 + updated record; 400 missing/empty name; 404 unknown id; 409 duplicate name. Display name only (see note below) |
| GET | `/api/voices/:id/file` | stream the clip (for UI preview) |
| DELETE | `/api/voices/:id` | remove record + file |

```sh
curl -X POST http://127.0.0.1:3100/api/models/example-kokoro/speak \
  -H 'content-type: application/json' -d '{"text":"Hello"}' -o record.json
curl -o out.wav "http://127.0.0.1:3100$(jq -r .url record.json)"
```

**Voice renames are display-name only:** `PATCH /api/voices/:id` updates the
record's `name` (trimmed); the voice id and the file on disk stay as-is —
the filename is a sanitized internal artifact, and everything user-facing
uses the name.

**Readiness checks** (`docs/decisions.md`): the binary and model files are
fs-stat'ed per request — no caching, no startup snapshot — so downloads
landing mid-session are picked up immediately. "Missing" = not exists or
0 bytes. `/api/health` reports `llamaTts: {path, exists}` for the global
binary; each model in `/api/models` carries `available` (all its files
present), `missing` (`[{kind: "model"|"mmproj", path}]`), and
`downloadCommand`. Startup logs a warning for anything missing but never
refuses to serve. `speak` additionally pre-flights the binary and the
requested model's files before spawning: when something is missing it fails
with a descriptive 503 (missing paths + the model's `downloadCommand` when
configured + a hint to check the config paths) instead of an opaque 502.

**MP3 download** (`GET /api/audio/:id?format=mp3`): on-demand conversion via
the system `ffmpeg` (`-codec:a libmp3lame -q:a 4`, piped to memory) —
nothing is stored, the library stays WAV-only. ffmpeg is located per request
by scanning `PATH` (no caching, so installing it mid-session just works);
missing → 503 with an install hint, conversion failure → 500 with the stderr
tail. The mp3 response carries `content-type: audio/mpeg` and a
`content-disposition: attachment` filename (`.wav` → `.mp3`). Requires
system ffmpeg (`docs/environment.md`).

Errors are JSON: 400/404/502/503/504 for expected failures; unexpected errors
return logged 500 without crashing. Audio persists in `audioDir` with an
`index.json` sidecar (survives restarts); uploaded voice clips persist in
`voicesDir` the same way. Each record carries a `title`:
non-empty lines of the spoken text joined (trimmed, space-separated) until at
least `tts.titleMaxChars` chars (config, default 30) are collected, then
capped at that length with `…` when cut —
shown as the audio player title in the UI. Older records without it display a
static fallback. Records also carry `text`: the full spoken text as sent to
`speak`, so each record is a self-contained turn for the chat interface (the
thread renders the stored text as the user bubble); `null` for records saved
before this field existed. Records also carry `command`: the spawned
`llama-tts` argv joined (same string as the server log line); the UI shows
it read-only via the reply's three-dot menu → "Show command"
(`docs/decisions.md` "Chat interface"); `null` for records saved before
this field existed.

## Lifecycle

One-shot generations (Phase A rewrite, `docs/decisions.md`): there is no
persistent model process and no start/stop endpoints. Every `speak` spawns
`llama-tts`, which loads the model, synthesizes, writes the WAV, and exits on
its own. A global FIFO queue serializes generations — one at a time,
unbounded wait. A generation exceeding `tts.timeoutMs` is killed (SIGTERM,
then SIGKILL after `process.shutdownGraceMs`). There is **no input-length
cap**: over-long text is not rejected up front — it runs until the timeout
and then 504s. The timeout is global (all models share `tts.timeoutMs`);
safe text length is model-dependent because CPU speed per word differs
(e.g. ~1400 words for Kokoro on this machine — see `docs/models/kokoro.md`).
`/status` reports `{busy, queue}` — there is no process state anymore. Backend shutdown just stops
serving; in-flight one-shot children finish and exit on their own.

## Testing & layout

`bun test`: 138 tests / 11 files, dummy fixture in `tests/fixtures/` (dummy
llama-tts binary); `e2e.test.js` wires all real modules against it. Source:
`src/index.js` (root), `config.js`, `logger.js`, `errors.js`,
`http/{server,routes,responses}.js`, `models/{registry,llama-tts,availability}.js`,
`processes/runner.js`, `tts/service.js`, `audio/{library,convert}.js`,
`voices/library.js`.

## Known limitations

- No streaming TTS; full WAV per request.
- No audio GC; no log rotation.
