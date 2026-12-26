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

### Voice library: separator + rename (settled this session)

Settled design: **rename changes the display name only** — the voice id and
the file on disk stay as-is (the filename is a sanitized internal artifact;
everything user-facing uses the name). **Rename UI is a small dialog** with
a pre-filled name field and OK / Cancel. The section divider is a plain
`<Separator />` from `ui/separator.tsx` (already installed).

- [ ] 1. Frontend: separator between the "Cloned voices" list and the
  "Upload a voice" form in `manage-voices-dialog.tsx` — one `<Separator />`
  between the two `FieldGroup`s. Update `docs/frontend.md` (manage-voices
  dialog entry) in the same session. Commit.
- [ ] 2. Backend: rename support — `rename(id, name)` in
  `backend/src/voices/library.js` (display name only; trims; empty name →
  400, unknown id → 404, duplicate name → 409; updates the record and
  persists `index.json`; file and id untouched) + `PATCH /api/voices/:id`
  in `backend/src/http/routes.js` accepting JSON `{ name }` → 200 + updated
  record. Unit tests for the library method and the route (incl. error
  paths). New row in the `backend/README.md` endpoint table + note the
  display-name-only semantics. Commit.
- [ ] 3. Frontend: replace the per-row trash button in
  `manage-voices-dialog.tsx` with a three-dot `DropdownMenu` (same pattern
  as `message-row.tsx`'s reply menu) with two items — "Rename" and
  "Delete". Delete keeps the existing flow (`confirm()` → `deleteVoice()` →
  toast + `onDeleted`). Rename opens a small dialog with a pre-filled name
  field (OK / Cancel); OK calls a new `renameVoice(id, name)` in
  `src/lib/api.ts` (PATCH) → success toast + new `onRenamed(record)`
  callback so `InputBox` refreshes the voices list and the selector label;
  failure (e.g. 409 duplicate name) → error toast with the backend message,
  rename dialog stays open. Update `docs/frontend.md` in the same session.
  Commit.