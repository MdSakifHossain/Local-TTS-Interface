# Frontend

Vite + React + TS (plain-JS code) + Tailwind v4 + shadcn/ui (preset
`b1VlIttI`, base-luma, Base UI). Rules: root `AGENTS.md`.

```sh
bun install && bun run dev    # dev server; /api proxied to http://127.0.0.1:3100
bun run build                 # production build → dist/
```

Backend must be running (or `bun run dev` from repo root starts both).

- UI: `src/App.tsx` — health badge, model cards (start/stop), speak card,
  audio-library Sheet. API client: `src/lib/api.ts`.
- Add components: `bunx --bun shadcn@latest add <name>`; alias `@/` → `src/`.
- Never touch scaffold files (`src/components/ui/*`, configs).
