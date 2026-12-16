# TODO.md

> **One session per step.** When a step is done, tick its `[x]` and update
> `HANDOFF.md` (current state + next step). Locked decisions live in
> `docs/decisions.md` — do not re-litigate them. Per-model specs (model file,
> mmproj, voice count, flags) are in `docs/model-backlog.md`; the exact proven
> commands are in `model-materials/<model>/command.sh`.

Nothing scheduled. Phases A–D (backend rewrite, model onboarding, frontend,
quant variants) are complete; history lives in git and `docs/`.

## Readiness checks — "is everything actually installed?" (planned, not started)

Goal: the app must be forgiving when the `llama-tts` binary, model files, or
mmproj files are missing — detect it, tell the user exactly what's missing,
and hand them copy-pasteable fix commands. Nothing is implemented yet; the
plan below was worked out in the planning session (see `HANDOFF.md` for open
questions — **resolve Q1–Q3 before step 1**).

### Design sketch (agreed direction)

- **Where checks live:** a small backend module (e.g.
  `backend/src/models/availability.js`) that fs-stats the expanded
  `llamaTtsPath`, and per model `modelPath` + `mmprojPath` (both optional).
  Checks must use the same `~` expansion as `config.js` (`expandHome`).
  Checks are cheap (a handful of stats) — run on demand per request, no
  caching, no startup-only snapshot.
- **What "missing" means:** file doesn't exist, or size is 0 (HF cache can
  leave stubs from interrupted downloads; the real files are symlinks into
  `blobs/`). Do **not** hash-verify — existence + non-zero is enough.
- **Binary check depth:** existence + executable bit only. Do **not** exec
  `llama-tts --version` at startup (slow, side-effecty).
- **API surface:**
  - `/api/models` + `/api/models/:id`: add per-model
    `available: boolean` and `missing: [{ path, reason }]`.
  - `/api/health`: add `llamaTts: { path, exists }` alongside the existing
    `llamaTtsPath`.
  - `POST /speak`: pre-flight check before spawn → clean 4xx (not an opaque
    502 ENOENT) whose message includes the missing paths and the fix command.
    Audio library and `/api/models` keep working when things are missing —
    never block those.
- **Fix commands data source (open question Q1):** remediation commands
  cannot be derived reliably from config paths (local cache paths with
  embedded snapshot hashes ≠ canonical URLs; and the binary is *built* from
  llama.cpp source, not downloaded). Plan: optional config fields —
  per-model `download` hint (repo + file list, or a raw command string) and a
  config-level binary build hint. Exact shape pending Q1.
- **Frontend:**
  - Models picker: mark unavailable models (badge + disabled or warned), and
    when one is selected show an inline alert with the exact copy-pasteable
    fix command — reuse `command-block.tsx` for the copy UI.
  - Speak errors: surface the backend's new descriptive error (it will
    contain the command) in the existing error path.
  - Evolution path (later, not step 1): a single "Setup" panel/sheet listing
    everything missing at once, replacing ad-hoc alerts.
  - Backend-unreachable case is already handled (`backendError` alert in
    `App.tsx`) — leave it.
- **Startup:** log a warning if the binary or any configured model file is
  missing; do not crash or refuse to serve.

### Steps

- [ ] **Step 0 — resolve open questions** (Q1–Q3 in `HANDOFF.md`) with the
  user; record answers in `docs/decisions.md`.
- [ ] **Step 1 — backend availability module + config hints:** add the
  availability checker; add optional config fields for download/build hints
  (schema v2 → v3 if needed, update `models.example.json` + README); wire
  into `/api/health`, `/api/models`, `/api/models/:id`; pre-flight check in
  `speak`; startup warning log; tests with fixture paths.
- [ ] **Step 2 — frontend surfacing:** unavailable-model badge + inline
  fix-command alert (copy button via `command-block.tsx`); speak-error
  passthrough; `docs/frontend.md` update.
- [ ] **Step 3 (optional, later) — Setup panel:** one place listing all
  missing pieces with commands; only if steps 1–2 prove clunky.