# HANDOFF.md — session handoff

Current state of the project, how to resume, and what comes next.
Read `AGENTS.md` first for the working rules; this file is the _state_.

Last updated: 2026-12-07 (repo-root bun workspaces: one command `bun run dev`
starts backend + frontend; API v0.3.0).

## One-paragraph status

The backend is feature-complete for its current scope and verified solid:
HTTP API with model lifecycle (start/stop/status), speech generation with
28 English Kokoro voices, persisted audio library, CORS for a browser
frontend, 57 passing tests with no real model required, and a live
end-to-end smoke test against the real Kokoro model passed (all happy
paths + all error paths). **The browser frontend is scaffolded** in
`frontend/` (Vite + React + shadcn/ui) with a starter page; speak form,
model controls and the audio library UI are next (see `TODO.md`).

## How to resume (fresh session)

```sh
export PATH="$HOME/.bun/bin:$PATH"     # bun lives here, not on default PATH

# One command from the repo root (bun workspaces, root package.json):
# starts backend (:3100, --watch) AND frontend Vite (:5173) in parallel.
cd <repo root>
bun install                            # once — frontend deps
bun run dev                            # full-stack start; Ctrl-C stops both

# Or backend only:
cd backend
bun test                               # expect: 57 pass, 0 fail
bun run start                          # API on http://127.0.0.1:3100
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/start   # ~1 s
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/speak \
     -H 'content-type: application/json' -d '{"text":"Hello"}'   # ~1-2 s
```

If the backend is already running, check first:
`curl http://127.0.0.1:3100/api/health`.
To stop everything: `pkill -f "bun src/inde[x].js"` (the `[x]` matters —
see AGENTS.md; a plain pattern kills your own shell).

Never touch ports 9931 or 46789 (user's own llama-server processes).

## What exists

### API (v0.3.0, all verified live)

| Method | Path                     | Notes                                                                                     |
| ------ | ------------------------ | ----------------------------------------------------------------------------------------- |
| GET    | `/api/health`            | `{status, version, uptimeSeconds}`                                                        |
| GET    | `/api/models`            | list incl. `voices` (28), `defaultVoice`, process state                                   |
| GET    | `/api/models/:id`        | single model view                                                                         |
| GET    | `/api/models/:id/status` | process state + pid                                                                       |
| POST   | `/api/models/:id/start`  | blocking until healthy; 409 if running/starting                                           |
| POST   | `/api/models/:id/stop`   | SIGTERM → SIGKILL after grace                                                             |
| POST   | `/api/models/:id/speak`  | `{text, voice?, lang?}` → 201 + audio record; 400 unknown voice/bad body; 409 not running |
| GET    | `/api/audio`             | library, newest first                                                                     |
| GET    | `/api/audio/:id`         | stream the WAV                                                                            |
| DELETE | `/api/audio/:id`         | remove record + file                                                                      |

Every response carries CORS headers; OPTIONS preflight returns 204.

### Code

- `backend/src/` — see AGENTS.md for the module map. ~10 small modules,
  each with one job: config, logger, errors, http (server/routes/responses),
  models (registry/llama-server argv builder), processes, tts
  (client/service), audio library.
- `backend/tests/` — 57 tests / 129 assertions in 8 files, including
  `e2e.test.js` which wires every real module together against a dummy
  llama-server fixture. No real model needed to run them.
- `backend/config/models.json` — real config (gitignored): server 3100,
  Kokoro on 9940 with `-mm` projector + `--tts-voice af_heart`, 28 voices,
  `defaultVoice: af_heart`, tts timeout 120 s, startup timeout 90 s,
  shutdown grace 5 s.

### Verified facts (don't re-test unless something changed)

- Kokoro starts in ~1 s, synthesizes a valid 24 kHz 16-bit mono WAV in ~1–2 s.
- All error paths return clean JSON: 400 (bad/empty text, malformed JSON,
  unknown voice with a helpful list), 404 (model/audio/route), 409 (wrong
  state), 502 (upstream failure).
- Audio library survives restarts (index.json sidecar); delete removes both
  record and file.

## Scope decisions (user-confirmed — do not revisit without asking)

- **English only.** The other 26 Kokoro voices (French/Hindi/Japanese/
  Mandarin/Italian/Portuguese/Spanish) are deliberately NOT configured.
  Kokoro needs pre-computed phonemes for them anyway; user declined.
- **No `speed`, no `raw_prompt`, no streaming** in the API for now.
- **No audio garbage collection** — delete via API is the cleanup story.
- Python is banned from this project (user has no Python knowledge and
  wants pure JS). The old voice-sample generation script + venv were
  removed; sample WAVs were removed. Don't reintroduce them.

## Frontend (v1 complete — scaffold + all three UI features)

`frontend/` at the repo root: Vite + React + TypeScript + Tailwind v4,
scaffolded via `bunx --bun shadcn@latest init --preset b1VlIttI --template vite`
(style `base-luma`, Base UI primitives, lucide icons, `@/` alias).
Installed components: `button`, `card`, `badge`, `alert`, `textarea`,
`select`, `field`, `separator`, `empty`, `tabs`, `radio-group`, `sheet`. The shadcn project skill is
committed at `.agents/skills/shadcn/` (installed with `npx skills add shadcn/ui`).

- `frontend/src/App.tsx` — the whole UI (plain JS/JSX, `@ts-nocheck`):
  health badge; model cards with state badge + Start/Stop buttons (2 s
  polling while starting/stopping; Start has a Play icon, Stop is a
  destructive variant with a Square icon); SpeakCard per running model
  (textarea + voice picker: Female/Male tabs — Kokoro voice id 2nd char
  `f`/`m` — with American/British sections of radio-card voice choices defaulting to `defaultVoice`,
  inline `<audio controls>`,
  400 shows backend message, 409 prompts to start); LibrarySheet (Library
  button in the header opens a right-side Sheet; on open it fetches
  `GET /api/audio`, newest-first list with player + voice badge +
  timestamp + size, delete per record, shadcn Empty state).
- `frontend/src/lib/api.ts` — plain-JS API client; errors thrown as
  `Error` with `.status` and the backend's `{error}` message.
- `frontend/vite.config.ts` — dev proxy `/api` → `http://127.0.0.1:3100`,
  so no CORS issues in dev.
- Verified live through the proxy with the real backend + Kokoro:
  start (~1 s) / 409 / stop, speak → 201 record → WAV streams (123 KB),
  400 unknown voice, library list / delete / 404 after delete.
  `bun run build` passes after every feature.
- `frontend/.git` from the scaffold was removed so the app is tracked by the
  root repo; `frontend/node_modules`/`dist` ignored via `frontend/.gitignore`.

Project-authored frontend files (`App.tsx`, `main.tsx`,
`components/theme-provider.tsx`) are converted to plain JS/JSX content with
`// @ts-nocheck` on line 1, per the rule in AGENTS.md. Scaffold/shadcn
files (`src/components/ui/*`, configs) are intentionally left in generated
TS form.

All three original frontend milestone items are done (model controls,
speak form, audio library). Remaining ideas are the parked list below and
root `TODO.md`.

Known UX wrinkle: `POST /start` blocks (can take seconds on a cold model
load). Fine for now; if it ever feels slow, the upgrade path is 202 +
polling `status` — a backend change, not a frontend workaround.

### Later ideas (parked, in rough priority)

1. Start-on-demand / auto-start configured model on boot.
2. Startup config check that reports "model file missing" clearly (HF
   snapshot hashes break when a repo revision is re-downloaded).
3. Second TTS model as a config-only entry (e.g. a cached Qwen3-TTS GGUF)
   to prove the registry story again.
4. Audio GC / max-library-size policy.

## Known limitations (documented in backend/README.md too)

- `POST /start` is blocking; no async 202 + polling.
- No streaming TTS; full WAV per request.
- Fixed config-declared ports; no dynamic allocation.
- `llamaServerPath` is global, not per-model.
- Log files accumulate; no rotation.

## Git

- Root: project root, branch `main`.
- `6cea370` — repo-root bun workspaces; one command `bun run dev` starts
  backend (--watch, :3100) + frontend Vite (:5173); docs updated.
- `e49fb35` — foundational backend (57 tests).
- `4eb05fa` — v0.3.0: voices/defaultVoice config + validation, CORS,
  hardened speak path, docs.
- `2e8227b` + `34880ac` — AGENTS.md / HANDOFF.md and README formatting.
  Working tree is clean at HEAD.
- `backend/config/models.json` and `backend/audio/*` are gitignored
  (local state); `models.example.json` is the committed template.
