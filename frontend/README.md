# Frontend

Browser UI for the Local TTS backend — a Vite + React + TypeScript app
scaffolded with `shadcn/ui` (preset `b1VlIttI`, base-luma style, Base UI
primitives, Tailwind v4).

## Run it

Requires the backend running on port 3100. From the repo root, `bun run dev`
starts backend and frontend together (bun workspaces); or start the backend
alone with `cd ../backend && bun run start`.

```sh
export PATH="$HOME/.bun/bin:$PATH"
bun install       # once
bun run dev       # dev server, /api proxied to http://127.0.0.1:3100
bun run build     # production build in dist/
```

The Vite dev server proxies `/api/*` to the backend (see `vite.config.ts`),
so no CORS setup is needed in development.

## Current state

Single-page UI (`src/App.tsx`, plain JS/JSX with `@ts-nocheck` per the
root `AGENTS.md` rule):

- Health badge + one card per model: state badge, Start/Stop buttons.
- Speak card (shown for running models): text + voice dropdown,
  inline audio playback, clean 400/409 handling.
- Audio library: newest-first list with player and delete; empty state.

API calls go through `src/lib/api.ts` (dev proxy handles `/api`).

## shadcn notes

- Components live in `src/components/ui/` — add more with
  `bunx --bun shadcn@latest add <component>`.
- Import alias: `@/` → `src/`.
- The project-level shadcn skill is in the repo root at `.agents/skills/shadcn/`.