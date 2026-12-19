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

- [ ] **Step 1 — Create the reusable `CommandDialog` component (new file,
  not wired up anywhere yet).**
  Add `frontend/src/components/command-dialog.tsx` exporting
  `CommandDialog`. It mirrors `ConfirmDialog`'s proven responsive pattern:
  `useIsMobile()` (`hooks/use-mobile.ts`) picks a bottom `Drawer` on mobile
  and a centered `Dialog` on desktop (`DialogContent className="sm:max-w-2xl"`,
  same as the current inline one in `chat-thread.tsx`). Props: `open`,
  `onOpenChange`, `command` (string), optional `title` (default `"Command"`).
  Body renders `<CommandBlock command={command} />` only when `command` is
  truthy; on mobile the drawer content must keep the block comfortable
  (header with the title, block below, no overflow breakage). Decision
  (don't re-litigate): **no** shared abstraction between `ConfirmDialog` and
  `CommandDialog` — they sit on different primitives (AlertDialog vs
  Dialog/Drawer); mirroring the pattern is the reusable form. Pure-JS
  convention. Not imported anywhere yet. Done when: `bun run build` passes in
  `frontend/`, app still works, committed.

- [ ] **Step 2 — Wire `ChatThread` to `CommandDialog` and retire the inline
  dialog.**
  In `frontend/src/components/chat-thread.tsx`: replace the inline
  `<Dialog>` "Show command" markup with
  `<CommandDialog open={commandRecord !== null} onOpenChange={(open) => { if (!open) setCommandRecord(null) }} command={commandRecord?.command} />`.
  Remove the now-unused `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle`
  imports; keep the `CommandBlock` import. Keep the single shared dialog and
  the `commandRecord` state in `ChatThread` (one dialog fed by whichever
  record's menu was clicked — never per-row dialogs). Smoke test at desktop
  and mobile widths (<768 px): reply three-dot menu → "Show command" shows
  the dialog/drawer with the command block, closes correctly on
  outside-click/Escape. Update the "Chat thread" section of
  `docs/frontend.md` (command dialog is now the reusable responsive
  `CommandDialog`; also mention it in the component conventions if a natural
  spot exists). `bun test` passes, committed.