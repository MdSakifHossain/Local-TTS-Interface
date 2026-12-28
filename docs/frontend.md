# Frontend conventions (user-mandated)

Applies only to project-authored files in `frontend/src/` (`App.tsx`,
`main.tsx`, `components/theme-provider.tsx`, future project files):

- **Feedback is shadcn toasts** (`ui/toast.tsx`, Base UI toast manager —
  `docs/decisions.md` "Toast notifications"; replaces the old native
  `alert()`s). `<Toaster />` mounts once in `main.tsx`; call sites use the
  thin wrapper `notify(type, message, opts)` from `src/lib/notify.ts`
  (opts: `title`, `timeout` — default 5000, `0` = persistent; `priority`).
  `message` becomes the toast `description` and must be **inline-only
  JSX** — Base UI renders it inside a `<p>`, so no `div`/`ul`/`CommandBlock`
  (React dev nesting warnings). Readiness feedback lives in
  `src/lib/readiness.tsx` and is **dialog-based for both error kinds**
  (toasts are for minor side-quest feedback only): the **missing-binary**
  error is `showMissingBinaryDialog(binaryPath)` — an imperative dialog
  naming the configured path and linking to the llama.cpp build docs
  (`LLAMA_CPP_BUILD_URL`); the **missing-model**
  error is `showMissingModelDialog(model)` — an imperative dialog via
  `showContent()` from `lib/dialog-manager.tsx` (names the model, lists
  each missing `model`/`mmproj` path from `model.missing`, shows
  `model.downloadCommand` as a `CommandBlock` with copy button, hints to
  check the paths in `backend/config/models.json`). The model-missing
  dialog fires when a model is **selected** and its `available` is `false`
  (from `/api/models` — effect in `App`) and on a speak **503**:
  `InputBox`'s internal `handleUnavailable` re-fetches health + models via
  the `BackendProvider` context `refresh()` (returns the fresh
  `{ health, models }`, or `null` if the re-check itself failed), then shows
  the binary-missing dialog if `llamaTts.exists` is `false`, else
  `showMissingModelDialog(freshModel)`, else a persistent error toast with
  the raw backend `err.message`. Non-503 speak errors keep the inline
  `Alert`. Minor action errors (MP3 download in `message-row.tsx`, clear
  chat in `clear-chat.tsx`) are 5 s error toasts. The backend-unreachable `Alert`
  in `App.tsx` is unrelated and unchanged. Toast position is the component
  default (bottom-right) — repositioning is an open question (see
  `HANDOFF.md`).
- `.ts/.tsx` extensions but **pure JS/JSX code — no TS syntax** (no
  `interface`, `type`, annotations, generics, `as`), starting with
  `// @ts-nocheck` on line 1.
- **API payload shapes are JSDoc typedefs** in `src/lib/api.ts`
  (`Model`, `ModelStatus`, `AudioRecord`, `Voice`, with `@returns` on the
  client functions) — documentation + editor hints only, still pure JS; the
  backend's exact shapes live in `backend/README.md` "API".
- **Bun/bunx only** for all frontend tooling — never npm/npx.
- **Never touch** scaffold/registry files: `src/components/ui/*`,
  `vite.config.ts`, `eslint.config.js`, tsconfigs, `src/lib/utils.ts`.
- The `@audiocn` registry (https://audiocn.dev, audio components) is
  registered in `frontend/components.json`; install its items with
  `bunx --bun shadcn@latest add @audiocn/<name>` from `frontend/`, same
  "don't hand-edit" rule. Installed so far: `audio-player` (+ `volume-control`,
  `hooks/use-audio-*`, `lib/audio/*`), `spinner`.
- **Dialog manager (`src/lib/dialog-manager.tsx`)** — the imperative dialog
  layer, mirroring the toast setup: `<DialogManager />` mounts once in
  `main.tsx` next to `<Toaster />`, and call sites import functions instead of
  mounting anything. API: `showContent({ title, children?, command? })` → void
  (fire-and-forget, mirrors `ContentDialog`'s props minus the controlled
  `open`/`onOpenChange`) and `confirm({ title?, description?, confirmLabel?,
  cancelLabel?, icon?, tone? })` → `Promise<boolean>` (true = confirmed, false
  = cancel/dismiss/replaced; `confirm` shadows `window.confirm` at import
  sites — intentional, like `toast`). **Single slot:** at most one dialog open
  at a time; a new call replaces the current one (a replaced confirm resolves
  false so its `await` can't hang). The manager is a thin shell — it renders
  the existing `ContentDialog`/`ConfirmDialog` with `open` forced true and no
  dialog logic reimplemented; `ConfirmDialog`'s `confirming` prop is
  deliberately unused (the dialog closes on confirm, async work happens at the
  call site). It imports only react + those two components — nothing
  app-specific — so **extracting it elsewhere = copy `dialog-manager.tsx` +
  `content-dialog.tsx` + `confirm-dialog.tsx` + `command-block.tsx`** (+ their
  `ui/*` deps, which any shadcn project has). Settled design:
  `docs/decisions.md` "Imperative dialog manager".
- **Confirmations always go through `ConfirmDialog`
  (`src/components/confirm-dialog.tsx`), called imperatively via `confirm()`
  from `src/lib/dialog-manager.tsx`** — never hand-roll an AlertDialog/Drawer
  confirmation again, and never mount `ConfirmDialog` at a call site
  (`DialogManager` is its only render site). It's
  responsive by default (centered dialog on desktop, bottom drawer on
  mobile); `confirm()` returns a `Promise<boolean>` (true = confirmed, false =
  cancel/dismiss) and the dialog closes as soon as the user chooses, so async
  work happens at the call site — the component's `confirming` busy prop
  still exists (component API unchanged) but the manager never uses it, so
  there is no in-dialog busy state. Defaults are
  destructive (trash icon, red confirm button); for non-destructive
  confirmations pass `icon` (any lucide icon) and
  `tone="default"`. Labels are overridable via `title`, `description`,
  `confirmLabel`, `cancelLabel`. If a confirmation need ever outgrows
  these props, extend this component — don't duplicate it.
- **Read-only command display always goes through `ContentDialog`
  (`src/components/content-dialog.tsx`), called imperatively via
  `showContent()` from `src/lib/dialog-manager.tsx`** — never hand-roll
  another command-viewer dialog and never mount `ContentDialog` at a call
  site. Responsive by default (centered dialog on desktop, bottom drawer on
  mobile); prop shape in its entry below.
- Input box (`input-box.tsx`): the whole speak flow with **zero props**
  (model list, selected model, selection setter, health/models refresh from
  `BackendProvider`; chat refresh from `ChatProvider`) — **no card chrome**
  (no `Card`/header/title; the card wrapper was removed as bulky), just the
  form. The text textarea and the model picker live in a single shadcn
  **`InputGroup`**
  (`ui/input-group.tsx`): `InputGroupTextarea` + a `block-end` addon holding
  the char count, the model **`NativeSelect`** (registry item
  `@shadcn/native-select`, `size="sm"`), the voice **`NativeSelect`** (hidden
  only when the model has neither declared voices nor `voiceCloning`), and the submit
  `InputGroupButton` (label "Send" / "Synthesizing…" / "Queued…").
  **Ctrl/Cmd+Enter** in the textarea submits the form (generates); plain
  Enter inserts a newline; **Shift+Enter** does nothing (swallowed). Submitting clears the textarea right away (the chat
  thread keeps the sent text); on a failed request the text is restored. The
  draft and the focus request live in `ComposerProvider` (see below). No separate model card
  grid or picker row — one compact control instead. No start/stop buttons, no
  state badge (there is no process state). The busy/queue status is polled
  **inside `InputBox`** via `useModelStatus(model.id)`
  (`src/hooks/use-model-status.ts`: `getModelStatus` every 2 s, cancelled-flag
  cleanup, best-effort catch) — no longer in `App`, so the poll doesn't
  re-render the whole tree; App's `key={selected.id}` remounts the card on
  model change, so no stale-payload guard is needed. While the
  request sits behind another model's generation a `FieldDescription` under
  the InputGroup shows "N generations ahead in the queue"
  (`status.queue - 1`). No 409 handling — speaking works any time, the
  backend queues it. The selected voice is **owned by `InputBox`** (`useState`,
  initialized from `model.defaultVoice ?? model.voices?.[0] ?? ""`); App's
  `key={selected.id}` remounts the card on model change, which resets it to
  the new model's default for free. For `voiceCloning` models the selector
  also lists the **voice library** from `VoicesProvider`
  (`src/hooks/use-voices.tsx` — `listVoices()` fetched there once on
  mount, best-effort: a failed listing just leaves the list empty; the
  composer keeps working) — in a "Cloned" `NativeSelectOptGroup`, plus an
  "Manage voices…" sentinel option (`MANAGE_VOICES`, exported from the
  provider, never a real value — picking it calls the provider's
  `setOpen(true)` and the controlled select snaps back). Uploads and
  deletions reach InputBox via the provider's `lastEvent` signal — see the
  Voices state bullet below.
  Models without a default voice (chatterbox) also get a "Default" option
  (`value=""` → the engine default). A cloned voice's **library id** is the
  selection and is sent as `voice` (the backend resolves it to cloned mode).
  **Pinned to
  the bottom of the viewport, chat-composer style:** the page is `h-svh`, the
  chat thread (`ChatThread`, with its own `MessageScroller` viewport) fills
  the `main` (`flex-1 min-h-0 overflow-hidden`), and the composer stays
  visible below it at all times.
- Manage-voices dialog (`manage-voices-dialog.tsx`, renamed from
  `upload-voice-dialog.tsx` in step 6): controlled dialog (`open` /
  `onOpenChange` / `voices` / `onUploaded(record)` / `onDeleted(record)` /
  `onRenamed(record)`) — rendered exactly once by `VoicesProvider` (its
  single render site, like `DialogManager` renders the manager dialogs), so
  Manage Voices opens from anywhere; the voices list is owned by the
  provider (uploads prepended in place, deletions removed, renames replaced
  in place — `onUploaded`/`onDeleted` also set the provider's `lastEvent`
  signal that drives InputBox's selection side effects). **Cloned voices
  list** — one row per voice with a play/stop toggle (streams
  `record.url` = `/api/voices/:id/file` through a single hidden `<audio>`
  element, one clip at a time; `playingId` state drives the icon; ended/error
  reset it) and a per-row three-dot `DropdownMenu` (same pattern as
  `message-row.tsx`'s menus) with **Rename** and **Delete**. Delete →
  `confirm()` (destructive by default) → `deleteVoice(id)` → success toast +
  `onDeleted(record)` (the provider removes it from the list; if it was the
  selected voice, InputBox falls back to the model default via the
  `lastEvent` signal); a failed delete is an error toast and the row stays. Rename → a small stacked dialog (`renaming`
  state) with a pre-filled name field, OK / Cancel → `renameVoice(id, name)`
  (PATCH, display name only — id and file untouched) → success toast +
  `onRenamed(record)` (the provider replaces the record in place, so the
  voice selector label updates); failure (e.g. 409 duplicate name) → error toast
  with the backend message and the rename dialog **stays open**. The list
  dialog is **list-only** — `showCloseButton={false}` on its `DialogContent`
  (no X; Esc + backdrop still close), title only (no description, no
  "Cloned voices" sub-heading). Empty list → one big centered **Upload
  voice** button (`size="lg"`, primary, Upload icon) — and the header's
  **+** icon button (`PlusIcon`, `aria-label="Upload voice"`) is hidden
  then; with voices it sits at the top-right corner of the header and
  opens a stacked **Upload voice** dialog — same inline
  pattern as the rename dialog (local `uploadOpen` state, no new file). The upload form: name field, hidden wav/mp3 file
  input (`accept` mirrors the backend's MIME aliases), the global
  **≥ 3 s clip hint** ("shorter clips fail silently on some models
  (ZONOS3)" — hint only, no duration check), plus a "wav or mp3, up to
  25 MB" hint in the dialog description; Cancel / Upload footer (Upload
  shows "Uploading…" while busy). Submit → `uploadVoice({ name, file })`
  (multipart; the browser builds the body — never set content-type by
  hand). Success → success toast, `onUploaded(record)` (the provider
  prepends the record to the library list; InputBox **auto-selects** it
  via the `lastEvent` signal), and **only the upload dialog closes** — the
  list dialog stays open with the new voice prepended. Failure (400 bad
  input / 409 duplicate name / 413 over the 25 MB cap) → error toast with
  the backend message and the upload dialog **stays open** so the
  name/file can be fixed. Closing the upload dialog resets the name/file;
  closing the list dialog also stops any preview playback. Not part of the
  dialog manager — it's a form dialog, not a confirm/content one; its
  delete confirmation goes through the manager's `confirm()` and its
  rename + upload dialogs stack on top (all plain nested dialogs, not
  manager entries).
- Command palette (`command-palette.tsx`): global command palette —
  `<CommandPalette />` mounts once in `App.tsx` and opens anywhere with
  **⌘K / Ctrl+K** (toggles; window-level `keydown` listener). Built on
  `ui/command.tsx` (shadcn Base UI `command` component, cmdk-backed —
  installed via `bunx --bun shadcn@latest add command`). Single "Actions"
  group, two items: **Clear Chat** — wired: `onSelect` closes the palette
  and calls the shared `clearChat(refresh)` helper (`src/lib/clear-chat.ts`,
  see App shell below); the item is **hidden when `count === 0`** from
  `useChat` (same gating as the header button). **Manage Voices** — wired:
  `onSelect` closes the palette and calls `useVoices().setOpen(true)`,
  opening the dialog rendered by `VoicesProvider`. The docs example's
  "Open Menu" trigger button was dropped since the palette is global.
- Command block (`command-block.tsx`): read-only view of the stored
  `record.command` string, styled like the shadcn code-block demo —
  "Terminal" title, download-as-`command.sh`/wrap-toggle/copy actions,
  numbered, bash-highlighted lines (`useHighlightedCode`). Always dark:
  wrapped in a local `.dark` div, and the shiki highlighter uses
  synthwave-84 for both token vars (see `src/lib/highlighter.tsx`). Owns
  `formatCommand` (pretty-print: one flag per line, `\` continuations),
  applied only when the `pretty` prop is true (the default); `pretty={false}`
  shows the raw command on a single line.
  Fed by the reply's three-dot menu → "Show command" — the live keystroke
  preview and its `buildPreviewCommand` helper are gone; the command is a
  stored string (`docs/decisions.md` "Chat interface").
- Content dialog (`content-dialog.tsx`): reusable responsive content
  dialog (renamed from `CommandDialog` once it grew a generic body) —
  centered `Dialog` (`sm:max-w-2xl`) on desktop, bottom `Drawer` on mobile
  (mirrors `ConfirmDialog`'s `useIsMobile` pattern; no shared abstraction
  between the two — different primitives). **Rendered only by
  `DialogManager`** (its single render site) — call sites never mount it;
  they call `showContent({ title, children?, command?, pretty? })`. The component is
  still controlled (Props: `open` / `onOpenChange` / **required `title`**
  (no generic default) / optional `command` / optional `children` /
  optional `pretty`, forwarded to `<CommandBlock />`), but the
  manager forces `open`/`onOpenChange`, so call sites pass nothing
  controlled. The body is `children` (any ReactNode); `command` renders
  a `<CommandBlock command={command} pretty={pretty} />` — on its own
  when there are no children, alongside them when both are set.
  Call sites today: `message-row.tsx`'s reply-menu "Show command" →
  `showContent({ title: "Command", command: record.command })` (pretty
  by default), and `readiness.tsx`'s `showMissingModelDialog(model)` →
  `showContent({ title, children, command: model.downloadCommand,
  pretty: false })` — the short download command stays on one line.
- Chat thread (`chat-thread.tsx`, rendered inside `App.tsx`):
  `ChatThread()` consumes the audio records, `loading`, and `pending` from
  `ChatProvider` (see below) — it no longer fetches or reports anything
  upward. It owns the shared player logic (one `useAudioPlayer` controller,
  `activeId` + ref, `togglePlay`, the stop-when-record-disappears effect)
  and the loading / empty / pending-placeholder states. The API's
  newest-first list is reversed so the oldest turn sits at the top. The per-record turn —
  user row + reply row + both three-dot menus — is a `MessageRow` component
  (`components/message-row.tsx`): it receives `record`, the shared
  `player`, an `active` flag (whether this record is loaded in the shared
  player), and the `onTogglePlay` callback, and consumes the
  composer draft from `ComposerProvider` (see below) for "Edit prompt". It
  also owns the frozen `IDLE_PLAYER` controller (non-active rows render it
  so their playhead stays still) and the `downloadAudio` helper. One turn
  per record:
  `MessageScrollerProvider autoScroll` → `MessageScroller` →
  `MessageScrollerViewport` → `MessageScrollerContent` → per-record
  `MessageScrollerItem` (`messageId`, `scrollAnchor` — the user's row is the
  anchor) wrapping a `MessageGroup` of two rows, each with a `MessageAvatar`
  (`Avatar` + `AvatarImage` + `AvatarFallback`: user rows use
  `public/user.svg` with fallback "You", reply rows use `public/vite.svg`
  with fallback "AI"): user `Message align="end"`
  (`Bubble` with the record's `text` — `BubbleContent` carries
  `whitespace-pre-line` so the user's newlines survive, HTML's default
  `white-space: normal` collapses `\n` to a space — + `MessageFooter` showing
  just `formatTime(createdAt)`; records without `text` — older
  entries — render audio-only, no user row). The user's bubble carries the
  same three-dot menu as the replies (trigger inside the `Bubble`, which is
  already `relative group/bubble`; floats just left of the bubble,
  `right-full mr-2`, revealed on bubble hover/focus): "Copy message"
  (`navigator.clipboard.writeText`) and "Edit prompt" (via `useComposer`:
  `setText(record.text)` + `requestFocus()` — InputBox's effect puts the text
  back into the composer textarea and focuses it with the caret at the end). The reply row is a `Message align="start"` holding
  a compact shared-player `AudioPlayer` (play/seek/remaining-time/rate,
  `shortcuts={false}` — the shared controller would make per-row shortcuts
  fight), styled as a pill (`w-72 rounded-full border bg-card px-2 py-1.5
  shadow-sm`) so it reads as sitting on top of the page background. It sits
  in a plain `group relative flex w-fit items-center` wrapper that only
  provides the hover group + positioning context for the three-dot menu. The reply row
  also carries a `MessageFooter` with the model meta
  (`ModelId` with each dash-separated segment capitalized — model name and
  the model/mmproj quant suffixes — `· prettyVoice`).
  `MessageScrollerButton` for jump-to-latest. Loading = centered `Spinner`,
  empty (and no `pending`) = `Empty`. Playback: one shared `useAudioPlayer`
  controller inside `ChatThread` (same pattern as the old library sheet —
  `activeId` state + ref, `playingId` synced via onPlay/onPause/onEnded/onError,
  `togglePlay` loads another record / toggles the active one, new src
  auto-plays; an effect stops playback when the active record disappears from
  a re-fetch). Only one clip plays at a time. Each reply carries a three-dot
  `DropdownMenu`: "Show command" (only when `command` is stored) →
  `showContent({ title: "Command", command: record.command })` (imperative —
  the dialog manager renders it; no local state), plus the two download items —
  "Download (.wav)" (plain link to `record.url`, saved as
  `record.filename`) and "Download (.mp3)" (fetches `record.url?format=mp3`
  — the backend converts on demand — then downloads the blob; neither item
  is ever disabled, and a failed MP3 conversion surfaces as an error toast
  instead of a corrupt file). The trigger
  reserves no space in the flow and is absolutely positioned just past the
  player's right edge (`left-full ml-2`, vertically centered) inside the
  `group` wrapper; it is `opacity-0` until the player is hovered
  (`group-hover:opacity-100`) or the button is keyboard-focused.
- Chat state (`ChatProvider` / `useChat`, `src/hooks/use-chat.tsx`, mounted in
  `main.tsx` inside `BackendProvider`): owns the audio `records`
  (`GET /api/audio` via `listAudio()`), the initial fetch, `loading`, the
  derived `count` (`records.length`), `refresh()` — a best-effort re-fetch
  that never throws and never re-shows the spinner (a listing failure is
  non-fatal; App's backend-unreachable Alert covers the unreachable case) —
  and `pending` (`{ text } | null`, set via `setPending` / cleared via
  `clearPending`). `ChatThread` consumes `records`/`loading`/`pending`;
  `InputBox` calls `setPending({ text })` at submit start and
  `clearPending()` in `finally`, and calls `refresh()` after a generation
  (then plays the `/sfx/completion.wav` chime); `ClearChat` reads `count`
  (trash-button + Ctrl+Shift+D gating) and calls `refresh()` after a clear
  chat.
- Backend state (`BackendProvider` / `useBackend`, `src/hooks/use-backend.tsx`,
  mounted in `main.tsx` next to `ThemeProvider`): owns `health`, `models`,
  `selectedId` + setter, `backendError`, `refresh()` (a single
  `Promise.all([getHealth, listModels])` that resolves with the fresh
  `{ health, models }` or `null` on failure — it never throws), and the derived
  `selected` (the picked model, else the first). `App` consumes these via
  `useBackend()`; the availability dialog effect stays in `App`; `InputBox`
  consumes `models`/`selected`/`setSelectedId`/`refresh` (its 503 readiness
  re-check lives there now).
- Error boundary (`src/components/error-boundary.tsx`): class component —
  the only class in the codebase (React requires a class for
  `componentDidCatch`) — that catches render/lifecycle errors in its subtree
  and shows a friendly fallback instead of blanking the page: a destructive
  `Alert` ("Something went wrong", a note that messages/audio are safe on the
  server, the error message in mono, and a **Reload** button); the full stack
  is logged to the console via `componentDidCatch`. Mounted twice: around the
  provider tree + `<App />` in `main.tsx` (inside `ThemeProvider`, sibling of
  `<Toaster />`) so a render error anywhere in the shell shows the fallback,
  and around `<ChatThread />` in `App.tsx` so a chat-only crash degrades to a
  fallback in the thread area while the header + composer keep working.
  Boundaries do not catch event-handler or async errors (React limitation).
- Composer state (`ComposerProvider` / `useComposer`,
  `src/hooks/use-composer.tsx`, mounted in `main.tsx` inside `ChatProvider`):
  owns the shared composer draft `text` + `setText` (one draft, so switching
  models keeps what was typed) and a `focusToken` counter bumped by
  `requestFocus()`. `InputBox` consumes `text`/`setText` (its `text` /
  `onTextChange` props are gone) and focuses the textarea via an effect when
  `focusToken` changes — a prev-token guard keeps it from stealing focus on
  mount (the textarea has `autoFocus`) — with the caret at the end; this
  replaces the old `getElementById("speak-text")` + `setTimeout(0)` hack. `App`
  no longer holds the draft or `handleEditPrompt`.
- Voices state (`VoicesProvider` / `useVoices`,
  `src/hooks/use-voices.tsx`, mounted in `main.tsx` outside
  `BackendProvider` — it no longer depends on the selected model): owns
  the cloned-voice library — `listVoices()`
  fetched once on mount regardless of the selected model (the library is
  global; the manage-voices dialog must be populated from the start),
  best-effort (a failed listing just leaves the list empty) — and the
  manage-voices dialog's
  `open`/`setOpen` pair. Renders `<ManageVoicesDialog>` exactly once (like
  `DialogManager`), so Manage Voices opens from anywhere (voice selector,
  palette). Uploads / deletions / renames mutate the list in place;
  `onUploaded`/`onDeleted` also set a `lastEvent` (`{ type, record } |
  null`) signal that `InputBox` consumes (render-phase "adjust state when
  an event changes" pattern, with a prev-event snapshot so a stale event
  doesn't re-fire on model-switch remount) to auto-select a fresh upload
  and fall back to the model default when the selected voice is deleted —
  the voice selection itself stays in `InputBox` ("local state stays
  local"). `MANAGE_VOICES` (the voice selector's sentinel option) is
  exported from here.
- App shell (`App.tsx`): header = `<Header />` (`components/header.tsx` —
  logo/title, `<ClearChat />` (`components/clear-chat.tsx` — the
  "Clear chat" trigger: ghost trash-icon button and **Ctrl+Shift+D**
  window-level shortcut, both calling the shared `clearChat(refresh)`
  helper;
  button and shortcut are gated on
  `count > 0` from `ChatProvider`, so the button hides and the shortcut
  no-ops when the chat is empty), and the API-version badge (`offline` /
  `connecting…` while health is unknown) — the header reads `health` /
  `backendError` from `useBackend()` itself. Clear chat is fully imperative and lives in the shared helper
  `src/lib/clear-chat.ts` — `clearChat(refresh)`, taking ChatProvider's
  `refresh` as an arg so it stays a plain function, not a hook; both
  `ClearChat` (button + shortcut) and the command palette's "Clear Chat"
  item call it. Flow: `await confirm({ … })` from the dialog manager (no
  local `open`/`confirming` state, no mounted `ConfirmDialog`), return
  early when it resolves false, else `clearAudio()` → `refresh()` (empty)
  → **success toast**; a failure surfaces as an error toast
  (`notify("error", …)`). The dialog closes on confirm — the async work and
  toasts happen after it closes.
  When a generation finishes, `InputBox` itself calls `chat.refresh()` and
  plays the `/sfx/completion.wav` chime.
- Pending generation: `ChatProvider` owns `pending` (`null` or `{ text }`).
  While set, a placeholder turn renders at the bottom
  of the thread: the user's text bubble (`align="end"`, no footer) plus a
  muted reply bubble holding a shimmering "Synthesizing…" stub — both rows
  carry the same sender avatars as real turns (the `shimmer`
  utility from `shadcn/tailwind.css`, per the chat rules — no custom
  keyframes). No streaming: the real record pops in via ChatProvider's
  `refresh()` on completion. `InputBox` calls the context's
  `setPending({ text: spoken })` at submit start and `clearPending()` in
  `finally`, so the captured text survives composer edits mid-generation;
  `InputBox` calls `chat.refresh()` on success so the thread re-fetches and
  the record pops in.
