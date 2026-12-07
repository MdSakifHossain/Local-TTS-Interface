# TODO.md — active tasks

## In progress

(none)

## Pending

- [ ] Parked (from HANDOFF.md, in priority order):
      1. Start-on-demand / auto-start configured model on boot.
      2. Startup config check reporting "model file missing" clearly.
      3. Second TTS model as a config-only entry.
      4. Audio GC / max-library-size policy.

## Completed

- [x] Repo-root bun workspaces: one command `bun run dev` starts backend
      (--watch, :3100) + frontend Vite (:5173) in parallel.
- [x] Backend v0.3.0: lifecycle API, speak, audio library, CORS, 57 tests
      (commits `e49fb35`, `4eb05fa`).
- [x] Frontend scaffold: Vite + React + TS + shadcn/ui in `frontend/`,
      `/api` proxy to backend, starter page (`8870cff`).
- [x] Frontend: project files converted to plain JS/JSX with `@ts-nocheck`
      (`89a60d8`; rule in AGENTS.md).
- [x] Frontend: model start/stop controls (`bd726fd`).
- [x] Frontend: speak form — text + voice dropdown, inline audio playback,
      400/409 handling (`41c841e`).
- [x] Frontend: audio library — list, play, delete (`538da8d`).
- [x] Frontend: audio library in a right-side Sheet (header Library
      button), fetched on open.