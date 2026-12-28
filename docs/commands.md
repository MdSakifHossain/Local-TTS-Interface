# Commands

```sh
bun install                          # once, repo root (workspaces)
bun run dev                          # backend (:3100 --watch) + frontend (:5173)

cd backend && bun test               # no real model needed
cd backend && bun run start          # API on 127.0.0.1:3100

pkill -f "bun src/inde[x].js"                      # stop backend
pkill -f "Local-TTS-Interface/frontend/node_module[s]"  # stop frontend dev server (vite)

# Clean-up rule (AGENTS.md): kill every process you start before ending the
# session, then verify with `ps` / a port check. Patterns use the bracket
# trick (e.g. `inde[x]`, `node_module[s]`) and stay specific to the server
# process, so `pkill -f` never matches the shell running it (even one that
# `cd`'d into the project).

curl -X POST http://127.0.0.1:3100/api/models/kokoro-f32-f16/speak \
     -H 'content-type: application/json' -d '{"text":"Hello","voice":"af_heart"}'
```
