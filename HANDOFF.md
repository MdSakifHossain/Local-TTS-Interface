# HANDOFF.md — session handoff

Rules: `AGENTS.md`. This file = state. Last updated 2026-12-07.

## Status

Backend feature-complete and verified: lifecycle API, speak (28 English
Kokoro voices), persisted audio library, CORS, 57 tests passing without a
real model, live e2e smoke test passed (happy + all error paths). Frontend
v1 complete in `frontend/` (Vite + React + shadcn/ui, plain-JS code): model
start/stop, speak form, audio-library Sheet — all verified live through the
dev proxy with real Kokoro. API v0.3.0. Working tree clean at `660d41b`.

## Resume

```sh
export PATH="$HOME/.bun/bin:$PATH"
bun install && bun run dev   # repo root: backend :3100 + frontend :5173
curl http://127.0.0.1:3100/api/health   # check if already running
pkill -f "bun src/inde[x].js"           # stop (kills model children)
```

Never touch ports 9931/46789. API + config details: `backend/README.md`.
Code layout: `backend/src/` (~10 small modules; `ls` it).

## Scope decisions (user-confirmed — don't revisit without asking)

- English only; the other 26 Kokoro voices deliberately not configured.
- No `speed`, no `raw_prompt`, no streaming in the API.
- No audio GC — delete via API is the cleanup story.
- Python banned; old voice-sample script + venv removed — don't reintroduce.

## Verified facts

- Kokoro: starts ~1 s, 24 kHz 16-bit mono WAV in ~1–2 s.
- Errors return clean JSON: 400 (bad/empty text, bad JSON, unknown voice),
  404, 409, 502. Library survives restarts; delete removes record + file.
- Frontend live-tested: start/409/stop, speak → 201 → WAV streams (123 KB),
  400 unknown voice, library list/delete/404. `bun run build` passes.

## Key files

- `frontend/src/App.tsx` — whole UI: health badge, model cards (2 s polling
  while starting/stopping), SpeakCard (voice picker: Female/Male tabs by voice
  id 2nd char, American/British radio-card sections), LibrarySheet (right-side
  Sheet, fetched on open). `src/lib/api.ts` — client; errors are `Error` with
  `.status`. `vite.config.ts` proxies `/api` → :3100.
- `backend/config/models.json` — gitignored real config (Kokoro on 9940,
  `-mm` projector, `--tts-voice af_heart`, 28 voices, timeouts 120/90/5 s).
  `models.example.json` is the committed template. `frontend/.git` removed;
  tracked by root repo.
- shadcn skill committed at `.agents/skills/shadcn/`.

## Known limitations

- `POST /start` blocks (no 202 + polling; upgrade path if it feels slow).
- No streaming TTS; fixed config ports; `llamaServerPath` global; no log rotation.

## Parked ideas (see TODO.md)

1. Auto-start / start-on-demand model. 2. Startup check reporting missing
model files clearly (HF snapshot hashes break on re-download). 3. Second
TTS model as config-only entry. 4. Audio GC / max-library-size.

## Git log (recent)

`660d41b` HANDOFF update · `6cea370` bun workspaces + `bun run dev` ·
`a5e1c55` library Sheet · `b23b42d` 4 voice cards + bun-only rule ·
`e49fb35` backend foundation · `4eb05fa` v0.3.0 voices/CORS hardening.
