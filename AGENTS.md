# AGENTS.md — working rules for this project

Read this first. It exists so any AGENT (or human) can work on this repo in a fresh session without breaking anything or re-litigating settled decisions.

## What this project is

A **local-first TTS manager**: a Bun backend that manages llama.cpp `llama-server` processes, synthesizes speech from TTS models (currently Kokoro-82M), serves generated audio, and exposes an HTTP API for a browser frontend (frontend not built yet).

## Hard constraints (do not violate)

- **Runtime: Bun only. Language: modern JavaScript (ES modules). No TypeScript.**
- **No frameworks, no unnecessary dependencies.** Prefer built-in Bun APIs (`Bun.serve`, `Bun.spawn`, `Bun.file`). `package.json` currently has zero runtime dependencies — keep it that way unless there is a strong reason.
- **Never build shell command strings from user input.** Child processes are spawned only via argv arrays; `args` must be an array of strings (validated at config load — plain strings are rejected). This is what makes shell injection structurally impossible.
- **No silently swallowed errors.** Expected failures are `ApiError` with a proper HTTP status (400/404/409/502); unexpected errors bubble to the central 500 handler in `src/http/server.js` and get logged. Never crash the server, never return a bare 500 with no log line.
- **Model-specific logic lives in config, not code.** Adding a TTS model must be a single JSON entry in `backend/config/models.json` — zero code changes. This was validated by plugging Kokoro in without editing any source file.
- **Tests must pass without a real model or llama-server.** Dummy child processes in `tests/fixtures/` mimic health/`/tts` endpoints, crashes, and hangs. If you add a feature, add a test that runs with the dummies.
- **Verify external APIs/CLI flags against current official docs — never assume.** (llama.cpp flags were verified against its `tools/server/README.md` and `docs/multimodal/tts.md`.)
- **Work incrementally; explain architectural decisions, don't decide silently.** Prefer the smallest change that satisfies the request. Read files before editing.

## Persistent project context

**The repository is the source of truth, not conversation history.**

A new session must be able to understand the current project by inspecting its files without depending on previous chat messages.

### Before starting work

1. Read this `AGENTS.md`.
2. Read `HANDOFF.md` for the latest project state and next steps.
3. Read `backend/README.md` for the current backend behavior and API.
4. Inspect the relevant source files, tests and configuration before changing them.
5. Check Git status and recent commits to understand existing modifications.
6. Verify important claims against the actual repository. Never assume documentation perfectly reflects implementation.

Do not reread every file in the repository for every small task. Inspect the files relevant to the task.

### After completing each meaningful task

1. Update `HANDOFF.md` with the verified current state, completed work, unfinished work and recommended next action.
2. Update `backend/README.md` if user-facing behavior, configuration or API documentation changed.
3. Record significant new architectural decisions and their rationale in `HANDOFF.md`. Do not duplicate decisions already documented here.
4. Update the relevant tests and run them.
5. Review Git status and summarize the files changed.

Keep persistent notes concise and factual. Do not copy entire conversations, lengthy terminal output or implementation details that can be discovered directly from the code.

### Task tracking

Maintain a root-level `TODO.md` as the project's active task list.

- Keep it short and actionable.
- Separate pending, in-progress and completed work.
- Each task should describe a concrete outcome.
- Update it after completing a meaningful task or changing priorities.
- Remove completed items from the active list once their completion is verified.
- Do not invent tasks or mark work complete without verification.
- Do not turn it into a duplicate of `HANDOFF.md`.

Create `TODO.md` if it does not exist and there is meaningful work to track. Do not create unnecessary documentation files just to satisfy a template.

### Session transitions

`HANDOFF.md` is the bridge between sessions.

Update it whenever:

- A session is ending with unfinished work.
- An implementation is partially complete.
- An important discovery or decision has not yet been reflected in permanent project documentation.
- The next session needs specific instructions to continue safely.

A useful handoff includes:

1. Current project state.
2. What was completed and verified.
3. Files created or modified.
4. Important decisions and discoveries.
5. Known problems and unresolved questions.
6. Exact next recommended action.

Distinguish verified facts from assumptions. Do not claim implementation is complete unless the repository confirms it.

## Context management

The conversation context is temporary working memory. Preserve important project knowledge in the repository.

- Do not waste context repeating information already documented.
- Avoid unnecessary broad file dumps and excessive terminal output.
- Prefer targeted searches and reading only relevant files.
- Break large tasks into small, independently verifiable milestones.
- Do not begin another major task when the current one is unfinished.
- Around 70% context usage, evaluate whether the current task can be completed and documented cleanly.
- Around 80% context usage, prioritize reaching a safe stopping point and updating project documentation.
- If a fresh session is preferable, prepare `HANDOFF.md` before ending.
- Do not trigger a handoff merely because a particular percentage was reached if the task is small and nearly complete.

These percentages are guidelines, not hard limits. Automatic compaction may happen independently.

## Git workflow

- Check `git status` before modifying files.
- Never overwrite or discard existing user changes without permission.
- Prefer small, meaningful commits over one enormous commit.
- Before risky changes, create a Git checkpoint when appropriate.
- Never commit secrets, real model configuration, generated audio or other ignored local data.
- Inspect the final diff before committing.
- Do not claim a clean working tree without checking it.

## Project layout

```text
Local-TTS-Interface/
├── AGENTS.md            # this file — rules
├── HANDOFF.md           # current state and session handoff
├── TODO.md              # active project tasks
├── package.json         # repo root — bun workspaces (frontend, backend);
│                        #   `bun run dev` starts both with one command
├── .gitignore
├── frontend/            # Vite + React + shadcn/ui (TS extensions, plain-JS code)
└── backend/
    ├── package.json     # version tracks the API version (currently 0.3.0)
    ├── README.md        # user-facing docs: config, API table, lifecycle
    ├── config/
    │   ├── models.example.json
    │   └── models.json  # real config, GITIGNORED, created on first run
    ├── src/
    │   ├── index.js
    │   ├── config.js
    │   ├── logger.js
    │   ├── errors.js
    │   ├── http/{server,routes,responses}.js
    │   ├── models/{registry,llama-server}.js
    │   ├── processes/process-manager.js
    │   ├── tts/{tts-client,service}.js
    │   └── audio/library.js
    └── tests/
```

This is the known project structure, not permission to reorganize it. Verify the actual repository before making structural changes.

## Commands

```sh
export PATH="$HOME/.bun/bin:$PATH"   # bun is NOT on the non-login shell PATH

# One command from the repo root (bun workspaces, root package.json):
# starts backend (:3100, --watch) AND frontend Vite (:5173) in parallel.
cd <repo root>
bun install          # once — installs workspace deps (frontend)
bun run dev          # full-stack start; Ctrl-C stops both

# Or per service:
cd backend
bun test
bun run start
bun run dev          # same as start, with --watch reload
bun src/index.js

cd frontend          # bun/bunx only — never npm/npx
bun install
bun run dev          # Vite dev server, /api proxied to :3100
bun run build        # tsc -b + vite build
```

Stop the backend (this also SIGTERMs model children via the shutdown hook):

```sh
pkill -f "bun src/inde[x].js"
```

Start/stop the model and talk to the API:

```sh
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/start
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/speak \
     -H 'content-type: application/json' -d '{"text":"Hello","voice":"af_heart"}'
curl http://127.0.0.1:3100/api/models
```

## Environment facts (this machine)

- llama-server binary: `/home/sakif/Projects/Applications/llama.cpp/build/bin/llama-server` (version 1.1.0-dev, build 12976). **CPU-only build — never add `-ngl` flags.**
- Kokoro weights (both required, TTS models need the multimodal projector):
    - `~/.cache/huggingface/hub/models--ggml-org--Kokoro-82M-GGUF/snapshots/ed4a98eab16351c7d803ff011e88267a5b036666/Kokoro-82M-F32.gguf`
    - same dir: `mmproj-Kokoro-82M-F16.gguf`
    - If the HF snapshot hash changes, the config paths break — fix `models.json`, not the code.
- **Ports to leave alone:** 9931 (user-run llama-router) and 46789 (user-run Qwen llama-server). Backend uses 3100; Kokoro uses 9940 (both from config).
- Git: repo root is the project root, branch `main`, user `MdSakifHossain <sakif015sakif@gmail.com>`.

Environment details are machine-specific. Verify them if they become relevant; do not assume they are portable to another machine.

## Kokoro specifics (verified, don't re-derive)

- 54 voices exist, but **only the 28 American/British ones are configured** — the user only wants English. `config/models.json` `voices` is the source of truth; `speak` rejects anything else with a 400.
- Kokoro has a text→phonemes step for **English only**. Non-English voices require pre-computed phonemes (`raw_prompt`) and are out of scope for now. Do not "fix" this by re-enabling them.
- `--tts-lang` accepts `en-us`/`en-gb`; the API's optional `lang` field maps to it. Voice prefix encodes language (`a`/`b` = English variants).
- No voice cloning, no streaming. `speed` exists upstream but is intentionally not exposed. Text >510 phonemes is auto-split by the server.
- Model starts in ~1 s; synthesis of a short sentence takes ~1–2 s on CPU.

## Architectural decisions (settled — see HANDOFF.md for rationale)

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only (no shell strings) — injection-proof by construction.
3. Readiness = polling llama-server's `GET /health`, not "process spawned".
4. `ProcessManager` takes config directly (not hung off the registry).
5. Log files via manual stream pumping (Bun `FileSink` is not a `WritableStream`; `pipeTo` throws). Writes are serialized so stdout/stderr don't interleave.
6. Stale-exit protection in `onExit` (compare `status.process !== exitedProc`) — an old process's exit event once corrupted a new process's state.
7. Fixed per-model ports from config; dynamic allocation deferred.
8. Audio library with `index.json` sidecar; random IDs, sanitized filenames (no path traversal possible).
9. CORS `*` on every response (incl. OPTIONS preflight) for the future browser frontend.

## Frontend conventions (user-mandated — single source of truth)

This rule applies **only to project-authored code files** in `frontend/src/`
(`App.tsx`, `main.tsx`, `components/theme-provider.tsx`, and any future
project components/pages we write):

- Files keep their `.ts`/`.tsx` extensions and filenames, **but the code is
  pure JavaScript/JSX. Never write TypeScript syntax in these files:** no
  `interface`, no `type` aliases, no type annotations, no generics,
  no `as` casts. The user must be able to read every file as plain JS.
- Each such file starts with `// @ts-nocheck` on line 1 (the build script
  runs `tsc -b`, and this keeps plain-JS contents from erroring).
- **Use Bun, never npm/npx, for all frontend tooling** — `bun install`,
  `bunx shadcn@latest ...`, `bun run build`, `bun run dev`. No `npm`/`npx`
  invocations anywhere in `frontend/`.
- **Do NOT touch** scaffold/registry files: `frontend/src/components/ui/*`
  (shadcn-generated), `vite.config.ts`, `eslint.config.js`, tsconfig files,
  `src/lib/utils.ts`. These stay in their generated form — never convert
  them, even when adding shadcn components.

## Definition of done for any change

1. `bun test` — all tests pass (currently 57 tests; verify the actual count).
2. New endpoints documented in `backend/README.md` (API table + example).
3. Live smoke test if the change touches HTTP/lifecycle: start backend, hit the happy path **and** the error paths with curl.
4. Commit with a descriptive message; keep the working tree clean.
5. Update `HANDOFF.md` and `TODO.md` if project state, scope or next steps changed.
6. Report what was changed, what was tested, test results and any known limitations.

## Working principles

- Think before changing architecture.
- Prefer boring, understandable solutions over clever abstractions.
- Do not add features the user did not request.
- Do not refactor unrelated code while implementing a task.
- Ask before making significant architectural changes or introducing dependencies.
- If requirements conflict with existing constraints, explain the conflict and ask before proceeding.
- When uncertain, inspect and verify rather than guessing.
