# TODO.md — active tasks

## In progress

(none)

## Pending

- [ ] Frontend: speak form — text box + voice dropdown from `GET /api/models`,
      `POST /api/models/:id/speak`, inline `<audio controls>` from the returned
      `url`; handle 400/409 cleanly.
- [ ] Frontend: model controls — start/stop buttons wired to
      `POST /api/models/:id/start|stop` with state badge refresh.
- [ ] Frontend: audio library — `GET /api/audio`, play + delete per record.
- [ ] Parked (from HANDOFF.md, in priority order):
      1. Start-on-demand / auto-start configured model on boot.
      2. Startup config check reporting "model file missing" clearly.
      3. Second TTS model as a config-only entry.
      4. Audio GC / max-library-size policy.

## Completed

- [x] Backend v0.3.0: lifecycle API, speak, audio library, CORS, 57 tests
      (commits `e49fb35`, `4eb05fa`).
- [x] Frontend scaffold: Vite + React + TS + shadcn/ui in `frontend/`,
      `/api` proxy to backend, starter page with health + model cards.