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

> The steps below implement the **imperative dialog manager** (settled design
> in `HANDOFF.md` "In flight: imperative dialog manager" and, once step 6
> lands, `docs/decisions.md`). Do them in order; each leaves the app working.

1. [ ] **Create `frontend/src/lib/dialog-manager.tsx`** — module-level
   single-slot store + `<DialogManager />` + `showContent` / `confirm` exports.
   - Store: `let current = null` (`null | { kind: "content" | "confirm",
     props, resolve? }`), `listeners = new Set()`, `subscribe(listener)`,
     `getSnapshot()` returning `current`, `emit()` calling listeners. A small
     `close()` helper clears `current` + emits and returns the cleared entry.
   - `showContent({ title, children?, command? })` → set `current` (kind
     `"content"`), emit, return void.
   - `confirm({ title?, description?, confirmLabel?, cancelLabel?, icon?,
     tone? })` → set `current` (kind `"confirm"`) holding a `resolve` from a
     new `Promise`, emit; return that `Promise<boolean>` (true = confirmed,
     false = cancelled/dismissed). Note: the export shadows `window.confirm`
     at import sites — intentional, like `toast`.
   - `<DialogManager />`: `const current = useSyncExternalStore(subscribe,
     getSnapshot)`; render **nothing** when `current` is null (conditional
     render, so the dialog unmounts on close and resets internal state).
     Otherwise render the existing component with `open` forced true and
     `{...current.props}` spread: `kind === "content"` → `<ContentDialog
     open onOpenChange={(o) => { if (!o) closeAndResolve(false) }} ...props />`;
     `kind === "confirm"` → `<ConfirmDialog open onOpenChange={(o) => {
     if (!o) closeAndResolve(false) }} onConfirm={() => closeAndResolve(true)}
     ...props />`, where `closeAndResolve(answer)` captures `current`, clears
     it + emits, then calls its `resolve?.(answer)`. The manager does NOT use
     ConfirmDialog's `confirming` prop (the promise resolves on choice; async
     work happens at the call site afterwards) — leave the prop on
     ConfirmDialog untouched.
   - Self-contained: imports only `react`, `ContentDialog`, `ConfirmDialog`.
     No app contexts/state — this is what makes it extractable (see step 6).
   - File is not mounted yet, so the app is unchanged. Verify: `cd frontend &&
     bun run build`.
2. [ ] **Mount `<DialogManager />` in `frontend/src/main.tsx`** — next to
   `<Toaster />` (inside `ThemeProvider`, sibling after `ErrorBoundary`, same
   as the toaster). Still called from nowhere, so behavior is unchanged.
   Verify: build + `bun run dev` smoke (page renders, no console errors).
3. [ ] **Migrate `frontend/src/components/clear-chat.tsx` to `confirm()`** —
   remove the `open` / `confirming` state, the mounted `<ConfirmDialog>`, and
   the `ConfirmDialog` import; replace `handleConfirm` with a single
   `handleClear`: `const ok = await confirm({ title: "Clear chat?",
   description: "All messages and generated audio will be deleted. This
   cannot be undone.", confirmLabel: "Clear chat" }); if (!ok) return;` then
   the existing body (`await clearAudio()`, `refresh()`, success toast; catch
   → `notify("error", err.message, { title: "Clear chat failed" })`). Wire
   both the trash button `onClick` and the Ctrl+Shift+D handler to
   `handleClear` (shortcut keeps its `count > 0` gate). Known UX delta,
   already decided: the dialog closes on confirm and the clear runs
   afterwards (previously it stayed open with a disabled button) — toasts
   cover the outcome. Verify: build + smoke button and shortcut, confirm and
   cancel paths, success + error toasts.
4. [ ] **Migrate `chat-thread.tsx` + `message-row.tsx` to `showContent()`** —
   in `message-row.tsx`: the "Show command" dropdown item (`onClick={() =>
   onShowCommand(record)}`, ~line 271) calls `showContent({ title:
   "Command", command: record.command })` directly; remove the `onShowCommand`
   prop from the `MessageRow` signature and its `@param` JSDoc (~line 115).
   In `chat-thread.tsx`: remove the `commandRecord` state (line ~47), the
   `onShowCommand={setCommandRecord}` prop (line ~128), the mounted
   `<ContentDialog>` block (lines ~176–184 incl. its comment) and the
   `ContentDialog` import; add the `showContent` import. Verify: build +
   smoke — dialog opens from a reply's three-dot menu (only on records with a
   stored `command`), closes via X / Esc / backdrop, mobile drawer path if
   reachable.
5. [ ] **Cleanup + extractability check** — `rg` for stale references:
   `commandRecord`, `onShowCommand`, `ContentDialog` / `ConfirmDialog`
   imports outside `content-dialog.tsx` / `confirm-dialog.tsx` /
   `dialog-manager.tsx` (the only remaining mounters should be the manager).
   Confirm `dialog-manager.tsx` imports nothing app-specific (only react +
   the two dialog components). Verify: `bun test` + frontend build.
6. [ ] **Docs** — `docs/decisions.md`: new settled decision "Imperative dialog
   manager" (decided 2026-12-19): pattern mirrors the toast manager
   (`<Toaster />` + `notify()`); single-slot store; `showContent` fire-and-
   forget, `confirm` resolves on choice with async work at the call site;
   manager is self-contained for extraction. `docs/frontend.md`: add a
   dialog-manager entry (file, API, mount point, single-slot, extract
   elsewhere by copying `dialog-manager.tsx` + `content-dialog.tsx` +
   `confirm-dialog.tsx` + `command-block.tsx`); update the ContentDialog /
   ConfirmDialog entries (now rendered by the manager; ConfirmDialog's
   `confirming` unused by it) and the ClearChat / ChatThread / message-row
   entries (imperative call sites, `onShowCommand` gone).
7. [ ] **Final verification + wrap-up** — `bun test`, frontend build, live
   smoke of both dialogs through both call sites (command dialog open/close,
   clear-chat confirm + cancel + shortcut), review the full diff, commit if
   anything is still uncommitted, clear `HANDOFF.md` back to just its header,
   clean tree.
