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

## Manage Voices redesign — Step 1 done, next: Step 2 (TODO.md)

Step 1 landed: **+** button (top-right of the manage-voices header) opens a
stacked "Upload voice" dialog (inline in `manage-voices-dialog.tsx`, local
`uploadOpen` state); success closes ONLY the upload dialog, failure keeps it
open. Smoke-tested live (script: `scratch/pw-test/smoke-step1.mjs`, run from
that dir with `node`; needs backend :3100 + vite :5173 up).

What Step 2 must know (deliberately left for Step 2):

- The **+** button currently sits at `absolute top-4 right-14` (just LEFT of
  the close X, matching its `bg-secondary size="icon-sm"` ghost styling).
  Step 2 removes the X via `showCloseButton={false}` on the list dialog's
  `DialogContent` (prop exists in `ui/dialog.tsx` — do NOT edit the registry
  file) — move the + button to `right-4` then.
- Still present in the list dialog, to be cleaned in Step 2: the dangling
  `<Separator />` below the list, and the empty-state text "No cloned
  voices yet — upload one below." (should become "No cloned voices yet" + a
  hint pointing at the **+** button); `DialogDescription` may need a touch-up.
- Base UI hides the dialog behind a nested modal from the a11y tree
  (`getByRole` won't find it) — smoke checks for "list still open behind the
  upload dialog" must query the DOM (`[data-slot="dialog-content"]`), not
  roles/visibility.
- The upload dialog's success path calls `closeUpload()` (resets
  name/file/uploading); the list dialog's `handleClose` still resets the same
  fields + stops preview playback — leave as is.