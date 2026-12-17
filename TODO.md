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

- [x] **MP3 download via on-demand ffmpeg conversion** — done: on-demand
  conversion (`backend/src/audio/convert.js`), `?format=mp3` on
  `GET /api/audio/:id`, tests, frontend menu item, docs.
