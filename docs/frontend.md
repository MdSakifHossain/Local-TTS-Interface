# Frontend conventions (user-mandated)

Applies only to project-authored files in `frontend/src/` (`App.tsx`,
`main.tsx`, `components/theme-provider.tsx`, future project files):

- `.ts/.tsx` extensions but **pure JS/JSX code — no TS syntax** (no
  `interface`, `type`, annotations, generics, `as`), starting with
  `// @ts-nocheck` on line 1.
- **Bun/bunx only** for all frontend tooling — never npm/npx.
- **Never touch** scaffold/registry files: `src/components/ui/*`,
  `vite.config.ts`, `eslint.config.js`, tsconfigs, `src/lib/utils.ts`.
- The `@audiocn` registry (https://audiocn.dev, audio components) is
  registered in `frontend/components.json`; install its items with
  `bunx --bun shadcn@latest add @audiocn/<name>` from `frontend/`, same
  "don't hand-edit" rule. Installed so far: `audio-player` (+ `volume-control`,
  `hooks/use-audio-*`, `lib/audio/*`), `spinner`.
- **Confirmations always go through `ConfirmDialog`
  (`src/components/confirm-dialog.tsx`)** — never hand-roll an
  AlertDialog/Drawer confirmation again. It's responsive by default
  (centered dialog on desktop, bottom drawer on mobile) and controlled
  (`open`/`onOpenChange`/`onConfirm`/`confirming`). Defaults are
  destructive (trash icon, red confirm button); for non-destructive
  confirmations pass `icon` (any lucide icon) and
  `tone="default"`. Labels are overridable via `title`, `description`,
  `confirmLabel`, `cancelLabel`. If a confirmation need ever outgrows
  these props, extend this component — don't duplicate it.
- Audio panel (`audio-panel.tsx`): the output player has a 2-column grid
  with Download (anchor `download={record.filename}`) and Delete
  (`deleteAudio` → `onDeleted(record.id)`, wired in `App.tsx` to refresh
  the library and clear the latest record) buttons — delete is immediate,
  no confirmation.
- Status dot (`status-dot.tsx`): pinging live indicator for "model alive" states.
  API: `status` (`"running"` = green + ping, `"stopped"` = amber static), optional
  `animate` (default `true`; disabled under `motion-reduce`), `className` passthrough
  for positioning. Colors live in one `STATUS_STYLES` map inside the component —
  never pass colors from call sites, extend the map instead. Ping only when running;
  stopped is deliberately static. `model-card.tsx` renders it inline in the card
  title (`state === "running"` → running, everything else → stopped).
- Audio library playback: one shared `useAudioPlayer` controller in
  `library-sheet.tsx` (owns the audio element, survives row unmount) passed
  as the `player` prop into the row's compact `AudioPlayer` (play/seek/
  remaining-time/rate pill). Header play button and inline player drive the
  same element; `playingId` state stays in sync via the hook's
  onPlay/onPause/onEnded/onError.
