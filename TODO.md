# TODO.md

> **One session per step.** Steps are deliberately small — a step should fit
> in a short session. When a step is done, tick its `[x]`, update
> `HANDOFF.md`, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md`; proven
> commands in `model-materials/<model>/command.sh`.
>
> **How to run:** the user says e.g. "start step 7" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step.

## Steps

- [ ] **MP3 download via on-demand ffmpeg conversion** — fully designed and
  machine-verified in `HANDOFF.md` ("Current state" section). One session is
  expected to finish it; if a session is interrupted, resume at the first
  unticked subtask (the code state tells the story). Subtasks are in
  dependency order — each leaves a working tree:
  - [ ] Backend: `backend/src/audio/convert.js` (`findFfmpeg` + `toMp3`)
    and the `?format=mp3` branch on `GET /api/audio/:id` in `routes.js`
  - [ ] Tests: `routes.test.js` — mp3 happy path (hand-crafted valid WAV),
    unknown-id 404, empty-`PATH` 503 with the pacman hint
  - [ ] Frontend: wire the dead "Download (.mp3)" menu item in
    `chat-thread.tsx` — fetch-first, alert-on-failure, blob download
  - [ ] Docs: `backend/README.md` endpoint row, ffmpeg line in
    `docs/environment.md`, clear `HANDOFF.md`, commit
