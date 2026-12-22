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

- [ ] **1. Missing-model readiness: toast → dialog.** The "model is not
  available on this device" feedback currently fires as a persistent error
  toast (`notifyMissingModel` in `frontend/src/lib/readiness.tsx`). Replace
  that delivery with an imperative dialog via `showContent()` from
  `frontend/src/lib/dialog-manager.tsx` (fires from anywhere, single slot,
  mounted once in `main.tsx`). Two call sites change:
  1. `App.tsx` — the effect that fires `notifyMissingModel(selected)` when
     the selected model has `available === false`.
  2. `SpeakCard`'s `handleUnavailable` — the 503 re-check branch that calls
     `notifyMissingModel(freshModel)`.
  Everything else stays a toast exactly as today — in particular
  `notifyMissingBinary()` (missing llama-tts binary) and all minor action
  toasts (MP3 download failure, clear-chat success/failure, generation
  errors). Rework `readiness.tsx`: replace `notifyMissingModel` with a
  dialog helper (e.g. `showMissingModelDialog(model)`) using
  `showContent({ title, children, command })` — title names the model,
  body lists each missing path from `model.missing` plus the config-paths
  hint, and the download command goes through the `command` prop
  (`CommandBlock`, copy button) instead of plain mono text — the toast
  `<p>` nesting constraint (decisions.md "Toast notifications" #2) does
  not apply to dialogs. Same triggers, same content rules as before;
  only the delivery mechanism changes. In the same session update
  `docs/decisions.md` "Toast notifications" #1–#2 (model-missing is now
  a dialog; binary-missing stays a persistent toast) and the readiness
  section of `docs/frontend.md`. Live smoke test: select a model with
  missing files → dialog appears with the download command; other toasts
  unchanged. `bun test` passes; commit.
