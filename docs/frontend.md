# Frontend conventions (user-mandated)

Applies only to project-authored files in `frontend/src/` (`App.tsx`,
`main.tsx`, `components/theme-provider.tsx`, future project files):

- **Readiness feedback is the browser's native `alert()` — no toast system**
  (settled in `docs/decisions.md` "Readiness checks" #1–#3). Two alerts live
  in `App.tsx`: `alertMissingBinary()` (points at the llama.cpp build docs,
  `LLAMA_CPP_BUILD_URL`) and `alertMissingModel(model)` (names the model, lists
  each missing `model`/`mmproj` path from `model.missing`, shows the
  copy/pasteable `model.downloadCommand` when present, and hints to check the
  paths in `backend/config/models.json`). The model-missing alert fires when a
  model is **selected** and its `available` is `false` (from `/api/models`).
  On a speak **503**, `SpeakCard` calls the `onUnavailable(err)` prop instead of
  showing its inline error `Alert`; `App.handleUnavailable` re-fetches health +
  models, then shows the binary-missing alert if `llamaTts.exists` is `false`,
  else the model-missing alert for the selected model, else falls back to the
  raw backend `err.message`. Non-503 speak errors keep the inline `Alert`. The
  backend-unreachable `Alert` in `App.tsx` is unrelated and unchanged.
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
- Audio panel (`audio-panel.tsx`): the output player has a 3-column grid
  with the **Command** popover button (shadcn `Popover`, added via
  `bunx --bun shadcn@latest add popover`; opens the `CommandBlock` for the
  current `command` prop, widened popover, `side="top" align="end"`),
  Download (anchor `download={record.filename}`), and Delete
  (`deleteAudio` → `onDeleted(record.id)`, wired in `App.tsx` to refresh
  the library and clear the latest record) buttons; delete asks for
  confirmation first (`ConfirmDialog`). The command preview
  (`command` prop from `App.tsx`) lives inside that popover, not above
  the player card.
- Speak composer (`speak-card.tsx`): the whole speak flow — **no card chrome**
  (no `Card`/header/title; the card wrapper was removed as bulky), just the
  form. The text textarea and the model picker live in a single shadcn
  **`InputGroup`**
  (`ui/input-group.tsx`): `InputGroupTextarea` + a `block-end` addon holding
  the char count, the model **`NativeSelect`** (registry item
  `@shadcn/native-select`, `size="sm"`), the voice **`NativeSelect`** (hidden
  for models with no declared voices — single built-in voice), and the submit
  `InputGroupButton` (label "Generate" / "Synthesizing…" / "Queued…"). No separate model card
  grid or picker row — one compact control instead. No start/stop buttons, no
  state badge (there is no process state). `App.tsx` defaults to the first
  model and polls `getModelStatus(selected.id)` every 2 s for the busy/queue
  indicator; a payload belonging to another model is ignored. While the
  request sits behind another model's generation a `FieldDescription` under
  the InputGroup shows "N generations ahead in the queue"
  (`status.queue - 1`). No 409 handling — speaking works any time, the
  backend queues it. The selected voice is **controlled by `App.tsx`**
  (`voice` / `onVoiceChange` props) so the command preview can use it; App
  resets it to the model default whenever the selection changes. **Pinned to
  the bottom of the viewport, chat-composer style:** the page is `h-svh`, the
  output area (`AudioPanel`) is the only scrollable `main` (`flex-1 min-h-0
  overflow-y-auto`), and the composer stays visible below it at all times.
- Command block (`command-block.tsx`): live preview of the
  llama-tts command for the current selection, shown inside the **Command**
  popover button in the audio panel's output-player button row (only when a
  `command` prop exists). `App.tsx` builds it on every
  keystroke/voice change via `buildPreviewCommand` (mirrors the backend's
  `buildLlamaTtsArgs`; output path shown as `<output.wav>`) and passes it as
  the `command` prop, using `modelPath`/`mmprojPath`/`lang`/`args` from the
  model view and `llamaTtsPath` from `/api/health`. Styled like the shadcn
  code-block demo — `command.sh` title + wrap-toggle/download/copy actions,
  numbered, bash-highlighted lines (`useHighlightedCode`). Always dark:
  wrapped in a local `.dark` div, and the shiki highlighter uses synthwave-84
  for both token vars (see `src/lib/highlighter.tsx`). Owns `formatCommand`
  (pretty-print) and the download helper.
- Chat thread (`chat-thread.tsx`, added in step 7 — **not yet wired into
  `App.tsx`**, that's step 10): `ChatThread({ refreshKey, pending })` fetches
  `GET /api/audio` itself (`listAudio()`) and re-fetches whenever
  `refreshKey` changes (new record, clear chat). The API's newest-first list
  is reversed so the oldest turn sits at the top. One turn per record:
  `MessageScrollerProvider autoScroll` → `MessageScroller` →
  `MessageScrollerViewport` → `MessageScrollerContent` → per-record
  `MessageScrollerItem` (`messageId`, `scrollAnchor` — the user's row is the
  anchor) wrapping a `MessageGroup` of two rows: user `Message align="end"`
  (`Bubble` with the record's `text` + `MessageFooter` meta
  `modelId · prettyVoice · formatTime`; records without `text` — older
  entries — render audio-only, no user row) and a reply
  `Message align="start"` (muted `Bubble` holding the compact shared-player
  `AudioPlayer`: play/seek/remaining-time/rate pill, `shortcuts={false}` —
  the shared controller would make per-row shortcuts fight).
  `MessageScrollerButton` for jump-to-latest. Loading = centered `Spinner`,
  empty (and no `pending`) = `Empty`. Playback: one shared `useAudioPlayer`
  controller inside `ChatThread` (same pattern as the old library sheet —
  `activeId` state + ref, `playingId` synced via onPlay/onPause/onEnded/onError,
  `togglePlay` loads another record / toggles the active one, new src
  auto-plays; an effect stops playback when the active record disappears from
  a re-fetch). Only one clip plays at a time.
- Pending generation (step 9): `ChatThread` takes a `pending` prop
  (`null` or `{ text }`). While set, a placeholder turn renders at the bottom
  of the thread: the user's text bubble (`align="end"`, no footer) plus a
  muted reply bubble holding a shimmering "Synthesizing…" stub (the `shimmer`
  utility from `shadcn/tailwind.css`, per the chat rules — no custom
  keyframes). No streaming: the real record pops in via `refreshKey` on
  completion. `App.tsx` wiring is step 10.
- Audio library playback: one shared `useAudioPlayer` controller in
  `library-sheet.tsx` (owns the audio element, survives row unmount) passed
  as the `player` prop into the row's compact `AudioPlayer` (play/seek/
  remaining-time/rate pill). Header play button and inline player drive the
  same element; `playingId` state stays in sync via the hook's
  onPlay/onPause/onEnded/onError. `chat-thread.tsx` uses the same pattern
  with its own controller (see the Chat thread bullet above).
