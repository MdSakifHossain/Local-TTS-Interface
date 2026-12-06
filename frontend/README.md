# Frontend

Browser UI for the Local TTS backend — a Vite + React + TypeScript app
scaffolded with `shadcn/ui` (preset `b1VlIttI`, base-luma style, Base UI
primitives, Tailwind v4).

## Run it

Requires the backend running on port 3100 (`cd ../backend && bun run start`).

```sh
export PATH="$HOME/.bun/bin:$PATH"
bun install       # once
bun run dev       # dev server, /api proxied to http://127.0.0.1:3100
bun run build     # production build in dist/
```

The Vite dev server proxies `/api/*` to the backend (see `vite.config.ts`),
so no CORS setup is needed in development.

## Current state

Minimal starter page (`src/App.tsx`): backend health badge and one card per
configured model showing voice count, default voice, and process-state badge.

Speak form and audio library are the next milestone (see root `TODO.md`).

## Code style rule

Files keep `.ts`/`.tsx` extensions (scaffold requirement), but all code is
**plain JavaScript/JSX** — no TypeScript interfaces or type annotations —
each file starts with `// @ts-nocheck`. See the "Frontend conventions"
section in the root `AGENTS.md`.

## shadcn notes

- Components live in `src/components/ui/` — add more with
  `bunx --bun shadcn@latest add <component>`.
- Import alias: `@/` → `src/`.
- The project-level shadcn skill is in the repo root at `.agents/skills/shadcn/`.