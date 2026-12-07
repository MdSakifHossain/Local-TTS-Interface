# Commands

```sh
bun install                          # once, repo root (workspaces)
bun run dev                          # backend (:3100 --watch) + frontend (:5173)

cd backend && bun test               # 57 tests, no real model needed
cd backend && bun run start          # API on 127.0.0.1:3100

pkill -f "bun src/inde[x].js"        # stop backend (also SIGTERMs model children)

curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/start
curl -X POST http://127.0.0.1:3100/api/models/kokoro-82m/speak \
     -H 'content-type: application/json' -d '{"text":"Hello","voice":"af_heart"}'
```
