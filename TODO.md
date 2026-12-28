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
> **Format:** every step is exactly one line —
> `- [ ] Step N: name — description` — starting directly with the step
> number, no sub-bullets, no multi-paragraph bodies. If a change needs
> more room than one line, it's more than one step: split it.
>
> **How to run:** the user says e.g. "start step 3" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step.
>
> **Ground rules for every step:** app keeps working, `bun test` passes,
> live smoke test if UI behavior changed, `docs/frontend.md` updated in the
> same session, committed. Never touch `src/components/ui/*` or other
> registry files. Pure-JS convention holds (`// @ts-nocheck`, no TS syntax).
> The settled state-architecture decision (Option B: two focused contexts)
> lives in `docs/decisions.md` "Frontend state architecture".

---

## Steps

- [x] Step 1: Manage Voices — add **+** button + stacked upload dialog — in `components/manage-voices-dialog.tsx` (provider untouched), add a ghost **+** icon button top-right of the header (`PlusIcon`, where the X was) that opens a stacked upload dialog (same inline pattern as the rename dialog — local `uploadOpen` state, no new file), moving the current upload form into it (name field, hidden wav/mp3 input, ≥ 3 s hint, 25 MB/wav-mp3 hint moved from the dialog description, Cancel / Upload footer with "Uploading…" busy label, title "Upload voice"); success → toast + `onUploaded(record)` + close only the upload dialog, failure → error toast + stays open, reset name/file on close. See `HANDOFF.md` for the user-approved defaults. Smoke test: **+** opens the upload dialog, successful upload toasts + prepends the voice + closes only the upload dialog. Update `docs/frontend.md`.

- [x] Step 2: Manage Voices — make the list dialog list-only — remove the inline "Upload a voice" form section + `Separator` from `components/manage-voices-dialog.tsx` (now redundant after Step 1), pass `showCloseButton={false}` to its `DialogContent` (prop exists in `ui/dialog.tsx` — do NOT edit the registry file; Esc + backdrop still close), update `DialogDescription` and the empty state ("No cloned voices yet" + hint pointing at the **+** button); keep per-row play/stop preview + Rename/Delete unchanged. Smoke test: ⌘K → Manage Voices shows the list only, no X, Esc closes. Update `docs/frontend.md`.
