# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in
  `AGENTS.md` and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## In flight: imperative dialog manager (planned 2026-12-19, steps 1–11 done)

**Goal (user-mandated):** make `ContentDialog` and `ConfirmDialog` callable
**code-style** — `showContent({...})` / `confirm({...})` from anywhere
(components, event handlers, plain functions) with no per-call-site component
import/mount, so the logic can later be lifted into other shadcn projects as-is.
Full step list: `TODO.md` steps 1–16. This planning session touched **only**
`TODO.md` + `HANDOFF.md` — no code changed.

**Settled design (do not re-litigate):**

- **Pattern: module-level manager**, mirroring the toast setup
  (`<Toaster />` mounted once + `notify()` callable from anywhere) — not a
  context/hook API, because hooks only work inside components and the user
  explicitly wants call-from-anywhere.
- **New file `frontend/src/lib/dialog-manager.tsx`** (lib precedent:
  `readiness.tsx` already ships JSX in `src/lib/`): single-slot external store
  (`current` + `listeners` + `useSyncExternalStore`) + `<DialogManager />`
  component + `showContent` / `confirm` exports. The manager is a thin shell:
  it renders the **existing** `ContentDialog` / `ConfirmDialog` with `open`
  forced true and the stored props spread — no dialog logic is reimplemented.
- **API:** `showContent({ title, children?, command? })` → void (fire-and-
  forget). `confirm({ title?, description?, confirmLabel?, cancelLabel?,
  icon?, tone? })` → `Promise<boolean>` (true = confirmed, false =
  cancel/dismiss). `confirm` shadows `window.confirm` at import sites —
  intentional, like `toast`.
- **Single dialog at a time** (a new call replaces the current one); queueing
  is YAGNI.
- **Mount:** `<DialogManager />` in `main.tsx` next to `<Toaster />`.
- **Confirm UX delta (decided, flagged for the user):** the dialog closes on
  confirm and the async work + toasts happen at the call site afterwards —
  ClearChat loses its old in-dialog `confirming` busy state. `ConfirmDialog`
  keeps the `confirming` prop (component API unchanged); the manager just
  doesn't use it. If the user objects, the alternative is an optional
  `onConfirm` async prop on the manager — don't build it speculatively.
- **Extractability:** the manager imports only react + the two dialog
  components — no app contexts/state. Reuse elsewhere = copy
  `dialog-manager.tsx` + `content-dialog.tsx` + `confirm-dialog.tsx` +
  `command-block.tsx` (+ their `ui/*` deps, which any shadcn project has).

**Migration scope (TODO steps 6–8):** `clear-chat.tsx` (drop `open`/`confirming`
state + mounted dialog → `await confirm()`), `chat-thread.tsx` +
`message-row.tsx` (drop `commandRecord` state, the shared `<ContentDialog>`
mount, and the `onShowCommand` prop entirely — the menu item calls
`showContent({ title: "Command", command: record.command })` directly).

**Next step:** TODO step 13 (update the stale `docs/frontend.md` entries:
ContentDialog/ConfirmDialog — now rendered by the manager, `confirming`
unused by it — and ClearChat/ChatThread/message-row — imperative call sites,
`onShowCommand` gone). Step 12 done — `docs/frontend.md` now has a
dialog-manager entry (file, API, mount point, single slot, extract-by-copying
list). Steps 1–11 done (10 = regression check:
`bun test` 100 pass, frontend build green): manager
complete and mounted (`<DialogManager />` in `main.tsx` next to
`<Toaster />`); `ClearChat` calls `await confirm()`; `MessageRow`'s "Show
command" menu item calls `showContent({ title: "Command", command:
record.command })` directly; `ChatThread` no longer holds `commandRecord`
state / the `onShowCommand` prop / the mounted `<ContentDialog>`. Stale-ref
sweep clean: no `commandRecord`/`onShowCommand` references left in
`frontend/src/`; `ContentDialog`/`ConfirmDialog` imported only by
`dialog-manager.tsx` + the two dialog files; `dialog-manager.tsx` imports
only react + those two components (nothing app-specific). Only remaining
stale mention is `docs/frontend.md` (step 13 handles it). Headless-
chromium smoke (`scratch/smoke/command-dialog-smoke.mjs`, needs backend on
:3100 + vite on :5173 and one seeded record in `backend/audio/index.json` —
**gotcha: the backend loads the index into memory at startup, so seed before
`bun run dev` or restart it after seeding**; `scratch/smoke/seed-record.mjs`
seeds a record with a command): menu opens dialog with title + command,
Esc/X/backdrop dismiss, console clean. `bun test` 100 pass, frontend build
green.