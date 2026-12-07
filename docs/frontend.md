# Frontend conventions (user-mandated)

Applies only to project-authored files in `frontend/src/` (`App.tsx`,
`main.tsx`, `components/theme-provider.tsx`, future project files):

- `.ts/.tsx` extensions but **pure JS/JSX code — no TS syntax** (no
  `interface`, `type`, annotations, generics, `as`), starting with
  `// @ts-nocheck` on line 1.
- **Bun/bunx only** for all frontend tooling — never npm/npx.
- **Never touch** scaffold/registry files: `src/components/ui/*`,
  `vite.config.ts`, `eslint.config.js`, tsconfigs, `src/lib/utils.ts`.
