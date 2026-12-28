# TODO.md

> **Atomic flat list.** Steps are one big flat list — no grouping, no
> sub-steps, no ordering constraints beyond the numbers. Each step is as
> small as possible; however many steps a change takes is fine. Every step
> is self-contained and leaves the app working. When a step is done, tick
> its `[x]`, update `HANDOFF.md` only if the next session needs to know
> something, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md` +
> `docs/models/`; live config in `backend/config/models.json`.
>
> **How to run:** the user says e.g. "start step 7" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step — the step description is written so it can be
> executed without re-deriving the design.
>
> **Ground rules for every step:** app keeps working, `bun test` passes,
> live smoke test if UI behavior changed, `docs/frontend.md` updated in the
> same session, committed. Never touch `src/components/ui/*` or other
> registry files. Pure-JS convention holds (`// @ts-nocheck`, no TS syntax).
> The settled state-architecture decision (Option B: two focused contexts)
> lives in `docs/decisions.md` "Frontend state architecture".

---

## Steps

- [x] **Wire the command palette's "Clear Chat" item.** Extract
  `handleClear` from `components/clear-chat.tsx` into a shared helper
  (`src/lib/clear-chat.ts` — `confirm()` → `clearAudio()` → `chat.refresh()`
  → toasts; takes `refresh` as an arg or consumes `useChat` — pick whichever
  keeps `ClearChat`'s button + Ctrl+Shift+D shortcut working unchanged).
  `CommandPalette`'s "Clear Chat" item calls it and closes the palette;
  **hide the item when `count === 0`** (matches the header button's gating;
  `count` comes from `useChat`). Live smoke test: palette item clears the
  chat after confirming; header button/shortcut unaffected. Update
  `docs/frontend.md` (palette bullet).

- [x] **Extract a `VoicesProvider` so Manage Voices can open from anywhere.**
  Mirror `ComposerProvider` (`src/hooks/use-voices.tsx`, mounted in
  `main.tsx`): owns the cloned-voices `voices` list (the `listVoices()`
  fetch + best-effort failure behavior currently in `InputBox`), the
  `MANAGE_VOICES` sentinel handling moves out, and an `open`/`setOpen` pair
  for the dialog. Render `<ManageVoicesDialog>` **from the provider** (its
  single render site, like `DialogManager`), with `onUploaded`/`onDeleted`/
  `onRenamed` mutating the provider's list. `InputBox` consumes `voices`
  from the context instead of local state (its voice selector + auto-select
  behavior unchanged); the "Manage voices…" sentinel option calls
  `setOpen(true)`. App keeps working exactly as before — no palette change
  in this step. Live smoke test: voice selector, upload, rename, delete,
  playback all still work.

- [x] **Wire the command palette's "Manage Voices" item.** With the provider
  in place: the item calls `setOpen(true)` + closes the palette; remove the
  now-unused local dialog state from `InputBox` if any remains. Live smoke
  test: ⌘K → Manage Voices opens the dialog. Update `docs/frontend.md`
  (palette bullet).

- [ ] **Redesign the Manage Voices dialog: list-only + separate upload
  dialog.** User-approved direction (see `HANDOFF.md` for the open
  questions + proposed defaults). Changes, all inside
  `components/manage-voices-dialog.tsx` (provider untouched — `open` /
  `setOpen` / `onUploaded` / `onDeleted` / `onRenamed` stay as they are):
  1. **List-only dialog:** remove the "Upload a voice" form section and
     the `Separator` that split it from the list; keep the per-row
     play/stop preview + three-dot Rename/Delete exactly as they are.
     Empty state becomes "No cloned voices yet" + a hint pointing at the
     new **+** button (no more "upload one below").
  2. **No X icon:** pass `showCloseButton={false}` to the manage
     dialog's `DialogContent` (the prop already exists in
     `ui/dialog.tsx` — do NOT edit the registry file). Esc + backdrop
     click still close it (Base UI default dismissible behavior).
  3. **New **+** button in the dialog header** (top-right, where the X
     was; ghost icon button, `PlusIcon` from lucide) that opens a
     stacked **upload dialog** — same inline-stacked-dialog pattern as
     the existing rename dialog (new `uploadOpen` state in the same
     file, no new component file). The upload dialog holds the current
     form: name field, hidden wav/mp3 file input (`ACCEPT` constant),
     the ≥ 3 s clip hint, Cancel / Upload footer (Upload busy label
     "Uploading…"). Title "Upload voice"; the 25 MB / wav-mp3 hint
     moves here from the manage dialog's description.
  4. **Upload flow:** success → success toast + `onUploaded(record)` +
     close ONLY the upload dialog (the list dialog stays open, new voice
     prepended via the provider); failure → error toast, upload dialog
     stays open. Reset name/file on upload-dialog close. `handleClose`
     (list dialog) keeps stopping preview playback.
  5. Update the manage dialog's `DialogDescription` (no more "or upload
     a new one" — point at the **+** button instead).
  Live smoke test: ⌘K → Manage Voices shows the list only, no X, **+**
  opens the upload dialog on top; a successful upload toasts, prepends
  the voice to the visible list, and closes only the upload dialog;
  Esc closes the topmost dialog first. Update `docs/frontend.md`
  (manage-voices bullet).
