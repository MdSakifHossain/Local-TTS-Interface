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

## Current state

Readiness-checks **Steps 1–3 are done.** Step 1 (backend): availability module
+ per-model `available`/`missing`/`downloadCommand` in `/api/models`,
`llamaTts: {path, exists}` in `/api/health`, startup warning. Step 2 (backend):
`speak` pre-flight — `createTtsService` takes an optional `config`; when present
it checks the binary + model files before spawning and throws a descriptive
**503** (missing paths + `downloadCommand` + config-path hint) instead of an
opaque 502; voice validation still runs first (400); no-config callers skip the
pre-flight. Step 3 (frontend): native `alert()`-only readiness feedback — two
helpers in `App.tsx` (`alertMissingBinary`, `alertMissingModel`); model-missing
alert fires on selection when `available === false`; on a speak **503**
`SpeakCard` calls the new `onUnavailable(err)` prop and `App.handleUnavailable`
re-fetches health + models then shows the matching alert (binary → model → raw
`err.message` fallback). Non-503 errors keep the inline `Alert`; the
backend-unreachable `Alert` is untouched. `docs/frontend.md` updated. Frontend
`bun run build` and backend `bun test` (95) pass; live curl confirmed the API
shapes the alerts consume.

**One open item for the user (non-blocking):** the binary-missing alert points
at `https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md` (default
guess for "the llama.cpp build page"). If that's not the intended URL, swap
`LLAMA_CPP_BUILD_URL` in `frontend/src/App.tsx`.

Nothing else scheduled — `TODO.md` has no pending steps.