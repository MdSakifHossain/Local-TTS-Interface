# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in `AGENTS.md`
  and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Current state (2026-12-17): MP3 download — planned & dry-run, NOT implemented

This session was planning-only. The dead **"Download (.mp3)"** menu item in
`frontend/src/components/chat-thread.tsx` (the `DropdownMenuItem` with no
`onClick`) gets wired to **on-demand ffmpeg conversion**. The design below was
dry-run and verified against this machine; the user confirmed the plan.
Implement it exactly as specified, then clear this file.

**Session strategy:** one session is expected to finish this. If it was
interrupted, `TODO.md` has the work split into atomic subtasks in dependency
order (backend → tests → frontend → docs) — resume at the first unticked one;
each leaves a working tree.

### Design (settled — do not re-litigate)

- **Nothing is stored.** Convert on demand and return the bytes in the same
  response. The library stays WAV-only: no `index.json` changes, no double
  disk usage, `remove`/`clear` untouched. No pre-conversion at save time
  (rejected), no browser-side encoding (rejected — needs a JS dep).
- **Endpoint:** `GET /api/audio/:id?format=mp3` — a query param on the existing
  route. Verified: Bun's router does NOT support suffix routes
  (`/api/audio/:id.mp3` — the `:id` param swallows the whole segment). No
  separate path. Unknown id still 404s first, as today.
- **New file `backend/src/audio/convert.js`** (routes.js stays logic-free):
  - `findFfmpeg()` — scans `process.env.PATH` dirs for an executable
    `ffmpeg` file: `isFile` + exec bit + >0 bytes (matches
    `availability.js`'s "missing = not exists or 0 bytes" rule). Plain fs
    stats, never executes the binary for detection. Per-request, no caching —
    installing ffmpeg mid-session just works.
  - `toMp3(wavPath)` — pre-flight `findFfmpeg()` first (like `speak`'s
    pre-flight). Missing → `ApiError` **503** with the curated hint below.
    Present → spawn
    `ffmpeg -hide_banner -loglevel error -i <wav> -codec:a libmp3lame -q:a 4 -f mp3 pipe:1`,
    buffer stdout in memory (clips are tiny), await exit; non-zero exit →
    `ApiError` **500** carrying the stderr tail. Catch spawn ENOENT too.
- **routes.js:** the `GET /api/audio/:id` handler branches on
  `?format=mp3` (read `searchParams` from `req.url`); no param → WAV exactly
  as today. Response for mp3: `content-type: audio/mpeg` +
  `content-disposition: attachment; filename="<record.filename with .wav →
  .mp3>"` (filename is already sanitized by `safeNamePart`).
- **Frontend (`chat-thread.tsx`):** `downloadAudio(record, format)` — for mp3,
  `fetch` the URL first (same-origin via the Vite proxy) so a failure never
  lands as a corrupt `.mp3`; on `!res.ok` → `window.alert(error message)`
  (native alert is the settled feedback mechanism, decisions "Readiness
  checks" #1); on success → blob download with the `.mp3` filename +
  `revokeObjectURL`. Wire the mp3 menu item's `onClick`. The WAV download
  stays a plain link (file is always there). Menu item is never disabled —
  the alert IS the UX.
- **Alert/hint text — Linux-only, user-confirmed; this machine is Arch:**
  ffmpeg not found on this machine, MP3 download needs it, install with
  `sudo pacman -S ffmpeg`, then retry. No other-OS hints.
- **No config changes, no new dependencies, no `/api/health` field changes.**
  (Eager health-field variant was considered and rejected: strictly more code,
  still needs the 503 for the vanish-between-check-and-click race.)

### Verified facts (2026-12-17, this machine)

- ffmpeg **n9.1** at `/usr/bin/ffmpeg`, `libmp3lame` encoder present. The exact
  command above tested: valid MPEG layer III output, **42 ms** for a 2 s clip
  → in-memory buffering is a non-issue.
- Arch Linux → pacman hint.
- Bun route-suffix behavior tested (see above).
- **Test wrinkle:** `backend/tests/routes.test.js`'s fake `speak` saves the
  bytes `"RIFFtest"` — not a valid WAV. The mp3 happy-path test must use a
  real WAV: hand-craft a minimal valid PCM-WAV buffer (44-byte header +
  silence, pure JS, no new deps). Missing-ffmpeg 503 test: empty
  `process.env.PATH` for one request (the scan is per-request), restore after.
  Existing tests never hit `?format=mp3`, so they're unaffected.

### When implementing (definition of done)

1. `cd backend && bun test` passes (new cases: mp3 happy path, unknown id 404,
   PATH-empty 503 with hint).
2. Live curl smoke: `?format=mp3` on a real record → `audio/mpeg` bytes;
   unknown id → 404; `PATH=` scenario → 503 hint (or test-only).
3. Docs in the same session: endpoint table row + note in `backend/README.md`;
   add an ffmpeg requirement line to `docs/environment.md` (machine
   requirement: system ffmpeg for MP3 download).
4. Clear this file (leave just the header), tick the TODO step, commit.