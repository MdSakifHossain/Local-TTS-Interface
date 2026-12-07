# Hard constraints

Moved out of `AGENTS.md` — still binding, read before any change.

- **Bun only, modern JS (ES modules), no TypeScript** (backend; frontend keeps
  `.ts/.tsx` filenames but see `docs/frontend.md`). Zero runtime dependencies
  in `backend/package.json` — keep it that way.
- **Never build shell strings from user input.** Child processes only via argv
  arrays (validated at config load; plain strings rejected).
- **No silently swallowed errors.** Expected failures = `ApiError` with 400/404/
  409/502; unexpected errors hit the central 500 handler in `src/http/server.js`
  and are logged. Never crash the server.
- **Model-specific logic lives in config, not code.** Adding a TTS model = one
  JSON entry in `backend/config/models.json`, zero code changes.
- **Tests pass without a real model/llama-server** — dummy child processes in
  `tests/fixtures/`. New features get tests using the dummies.
- **Verify external APIs/CLI flags against official docs — never assume.**
- **Python is banned** (user has no Python knowledge; pure JS only).
- Work incrementally, smallest change that satisfies the request, read files
  before editing, explain architectural decisions rather than deciding silently.
