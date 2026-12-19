# AGENTS.md — working rules (index)

Read first, so any session can work without re-litigating settled decisions.
This file holds the workflow; the details live in dedicated files:

| Topic                                   | File                  |
| --------------------------------------- | --------------------- |
| Hard constraints                        | `docs/constraints.md` |
| Settled architectural + scope decisions | `docs/decisions.md`   |
| Commands                                | `docs/commands.md`    |
| Machine-specific environment facts      | `docs/environment.md` |
| Per-model specifics (one file each)     | `docs/models/`        |
| Candidate TTS models (backlog)          | `docs/model-backlog.md` |
| Frontend conventions                    | `docs/frontend.md`    |
| Current state / what to do next         | `HANDOFF.md`          |
| Task list                               | `TODO.md`             |
| API docs                                | `backend/README.md`   |

Everything in this repo except the root `package.json` is the agent's arsenal
and instructions — agents keep `AGENTS.md`, `docs/`, `HANDOFF.md`, and
`TODO.md` up to date on the fly. The root `package.json` exists only for the
user (one command, `bun run dev`, spins up backend + frontend); don't treat
it as agent-facing material.

## Project

Local-first TTS manager: Bun backend managing llama.cpp `llama-server` processes
(model lifecycle, TTS via Kokoro-82M, audio serving, HTTP API) + a Vite/React
frontend in `frontend/`.

## Workflow

- Before work: read this file, `HANDOFF.md`, `backend/README.md`, and the
  relevant `docs/` files; inspect the code. Verify docs against code — docs
  that contradict code are wrong, fix them.
- **On-the-fly doc updates:** whenever anything changes (behavior, config,
  ports, decisions, environment, conventions), update the relevant doc in the
  same session — don't batch it to the end. This keeps sessions smooth.
- **Skills are living tooling:** if the skills available in this session
  aren't relevant to the current task, remove them; install new skills when
  the situation demands. Keep the skill set lean and task-appropriate.
- After work: run `bun test`; update `HANDOFF.md` if there's anything the next
  session must know (leave it empty otherwise — see its header); update
  `TODO.md` (delete verified-done items); review the diff.
- Git: root repo, branch `main`. **GOLDEN RULE: always `git add` and commit** — every completed change gets committed in the same session; never leave work uncommitted. Never commit secrets,
  generated audio, or ignored local data. `backend/config/models.json` is the
  one exception to the ignore-by-default rule — it is the golden model config
  and **must stay tracked/committed** (it contains local paths, no secrets).
  Never discard user changes. Small
  meaningful commits; checkpoint before risky changes. Don't record commit
  history in docs.
- Persistent context lives in the repo, not chat. Distinguish verified facts
  from assumptions.
- **Scratch work goes in `scratch/`** (repo root, git-ignored). Anything local
  that must not be tracked — cloning repos to read docs (e.g. llama.cpp),
  experiments, temp downloads — belongs there. Never commit anything under
  `scratch/`; don't put scratch work anywhere else.
- **`model-materials/<model>/` holds each TTS model's reference material**
  (tracked in git — preserve until all models are onboarded into the backend):
  `command.sh` is the user-tested llama-tts invocation (a reflection of the
  quick voice/audio regeneration process — use it to get the exact per-model
  flags and voices), and `props.json` is the model's metadata (voices,
  properties) for a quick look. Consult both before onboarding or debugging a
  model. Generated audio (`output/`) is not part of it — don't keep it.
- Don't add unrequested features or refactor unrelated code. Ask before
  significant architectural changes or new dependencies.

## Definition of done

1. `bun test` passes. 2. New endpoints documented in `backend/README.md`.
2. Live curl smoke test (happy + error paths) if HTTP/lifecycle changed.
3. Relevant `docs/` files and `HANDOFF.md`/`TODO.md` updated as needed.
4. Committed, clean tree.
5. Report changes, tests, limitations.
