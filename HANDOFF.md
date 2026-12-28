# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in `AGENTS.md`
  and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Manage Voices redesign — awaiting user answers (next step: the redesign step in TODO.md)

The user wants the Manage Voices dialog redesigned (the unticked TODO.md
step has the full spec + proposed defaults). **Before implementing, confirm with the user
whether the proposed defaults were accepted** (they were asked at the end of
the last session):

1. **+** button top-right of the dialog header, where the X was.
2. Successful upload closes ONLY the upload dialog — the list dialog stays
   open with the new voice prepended.
3. Failed upload keeps the upload dialog open (error toast).
4. Per-row play/stop preview + three-dot Rename/Delete unchanged.
5. Empty state: "No cloned voices yet" + hint pointing at the **+** button.

Facts verified this session that the implementation relies on:

- `ui/dialog.tsx`'s `DialogContent` already accepts `showCloseButton={false}`
  — the X is suppressed without touching the registry file. Base UI dialogs
  are dismissible by default (Esc + backdrop click), so removal is safe.
- The stacked-dialog pattern already exists in `manage-voices-dialog.tsx`:
  the rename dialog is inline in the same file with local state — the upload
  dialog should follow the same pattern (no new component file).
- `VoicesProvider` (`src/hooks/use-voices.tsx`) needs NO changes: it owns
  `open`/`setOpen`/`voices`/`lastEvent` and renders the dialog once; the
  redesign only restructures what's inside `ManageVoicesDialog`.
- The upload form currently lives inside the same dialog as the list (split
  by a `Separator`); its success path calls `handleClose(false)` (closes the
  whole dialog) — the new design closes only the upload dialog.
- Backend/library facts unchanged: voices are global (`/api/voices`, one
  saved voice "Nusrat" currently), the library fetch in `VoicesProvider`
  happens once on mount regardless of the selected model (fixed earlier —
  don't re-add the `voiceCloning` gate).