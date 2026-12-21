# TODO.md

> **Atomic flat list.** Steps are one big flat list — no grouping, no
> sub-steps, no ordering constraints beyond the numbers. Each step is as
> small as possible; however many steps a change takes is fine. Every step
> is self-contained and leaves the app working. When a step is done, tick
> its `[x]`, update `HANDOFF.md` only if the next session needs to know
> something, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md`;
> proven commands in `model-materials/<model>/command.sh`.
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


## Steps

> Implements the **imperative dialog manager**. Settled design (store shape,
> API, mount point, confirm UX delta, extractability) lives in `HANDOFF.md`
> "In flight: imperative dialog manager" — read it first; steps below are the
> atomic execution order. Steps 1–5 build the manager unmounted (app unchanged
> throughout); 6–8 migrate the call sites; 9–16 verify, document, wrap up.

1. [x] **Store** — create `frontend/src/lib/dialog-manager.tsx` with the
   single-slot store only: `current` (`null | { kind, props, resolve? }`),
   `listeners` Set, `subscribe`, `getSnapshot`, `emit`, `close`. No exports
   used yet. Verify: frontend builds.
2. [x] **`showContent`** — add `showContent({ title, children?, command? })`
   (sets `current` kind `"content"`, emits, returns void).
3. [x] **`confirm`** — add `confirm({ title?, description?, confirmLabel?,
   cancelLabel?, icon?, tone? })` returning `Promise<boolean>` (stores `resolve`
   on the entry; true = confirmed, false = dismissed). Shadows
   `window.confirm` at import sites — intentional, like `toast`.
4. [x] **`<DialogManager />`** — add the component: `useSyncExternalStore`,
   render nothing when `current` is null, else render `ContentDialog` /`ConfirmDialog`
   (by `kind`) with `open` true + `{...current.props}` and a `closeAndResolve`
   on dismiss/confirm. Imports only react + the two dialog components. Manager
   ignores ConfirmDialog's `confirming` prop (leave that prop untouched).
5. [x] **Mount** — render `<DialogManager />` in `main.tsx` next to
   `<Toaster />`. Still uncalled → no behavior change. Verify: build + dev
   smoke (page renders, no console errors).
6. [x] **Migrate ClearChat** — in `clear-chat.tsx`: drop `open`/`confirming`
   state + mounted `<ConfirmDialog>` + import; `handleClear` = `await
   confirm({ title: "Clear chat?", description: "All messages and generated
   audio will be deleted. This cannot be undone.", confirmLabel: "Clear chat" })`,
   return if false, else existing `clearAudio()`/`refresh()`/toasts; wire
   button + Ctrl+Shift+D (keep `count > 0` gate) to it. Verify: build + smoke
   button/shortcut, confirm/cancel, success/error toasts.
7. [x] **Migrate MessageRow** — "Show command" item calls `showContent({
   title: "Command", command: record.command })` directly (add import); remove
   the `onShowCommand` prop + its `@param` JSDoc. (ChatThread's `commandRecord`
   state/dialog go dead but stay untriggered — app works.) Do this before
   step 8.
8. [x] **Migrate ChatThread** — remove `commandRecord` state, the
   `onShowCommand={setCommandRecord}` prop, the mounted `<ContentDialog>` +
   comment + import. Verify: build + smoke (opens from reply menu, closes
   X/Esc/backdrop).
9. [x] **Stale-ref sweep** — `rg` for `commandRecord`, `onShowCommand`, and
   `ContentDialog`/`ConfirmDialog` imports outside the manager + the two
   dialog files; confirm `dialog-manager.tsx` imports nothing app-specific.
10. [x] **Regression check** — `bun test` + frontend build green.
11. [x] **decisions.md** — add settled decision "Imperative dialog manager"
   (2026-12-19): toast-mirroring pattern, single slot, confirm resolves on
   choice (async at call site), self-contained/extractable.
12. [x] **frontend.md: manager entry** — add a dialog-manager entry (file,
   API, mount point, single-slot, extract by copying `dialog-manager.tsx` +
   `content-dialog.tsx` + `confirm-dialog.tsx` + `command-block.tsx`).
13. [x] **frontend.md: update entries** — ContentDialog/ConfirmDialog (now
   rendered by the manager; `confirming` unused by it) and ClearChat/ChatThread/
   message-row (imperative call sites, `onShowCommand` gone).
14. [x] **Live smoke** — both dialogs through both call sites: command dialog
   open/close; clear-chat confirm + cancel + shortcut.
15. [x] **Commit + clear HANDOFF** — review diff, commit anything outstanding,
   reduce `HANDOFF.md` to just its header.
16. [ ] **Clean tree** — `git status` clean; done.
