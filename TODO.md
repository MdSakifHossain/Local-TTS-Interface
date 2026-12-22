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

Feature: **missing-model readiness — toast → dialog** (user decision
2026-12-19). The "model is not available on this device" feedback
(`notifyMissingModel`, `frontend/src/lib/readiness.tsx`) becomes an
imperative dialog via `showContent()` from `lib/dialog-manager.tsx`.
Everything else stays a toast exactly as today — in particular
`notifyMissingBinary()` and all minor action toasts (MP3 download
failure, clear-chat success/failure, generation errors). Same triggers,
same content rules; only the delivery mechanism changes. Docs are
finalized in step 3.

- [x] **1. Missing-model dialog helper + selection call site.** Add
  `showMissingModelDialog(model)` to `frontend/src/lib/readiness.tsx` using
  `showContent({ title, children, command })`: title names the model
  (`displayName ?? id`), body lists each missing path from `model.missing`
  plus the config-paths hint, download command goes through the `command`
  prop (`CommandBlock`, copy button) — the toast `<p>` nesting constraint
  (decisions.md "Toast notifications" #2) does not apply to dialogs. Switch
  the `App.tsx` effect (fires on selection with `available === false`) to
  the new helper. Keep the old `notifyMissingModel` toast helper for now —
  `SpeakCard` still uses it (removed in step 2). Smoke: select a model with
  missing files → dialog appears. `bun test` passes; commit.
- [x] **2. SpeakCard 503 path → dialog; drop the old toast helper.** Switch
  `SpeakCard`'s `handleUnavailable` 503 re-check branch to
  `showMissingModelDialog(freshModel)`, then delete `notifyMissingModel`
  (and any now-unused imports) from `readiness.tsx`. The binary-missing
  branch stays `notifyMissingBinary()` (toast). Smoke: trigger a speak 503
  with a missing model → dialog appears. `bun test` passes; commit.
- [ ] **3. Docs pass + full smoke.** Update `docs/decisions.md` "Toast
  notifications" #1–#2 (model-missing is now a dialog via
  `showMissingModelDialog`; binary-missing stays a persistent toast) and the
  readiness section of `docs/frontend.md`. Full smoke: selection dialog,
  503 dialog, binary-missing toast, minor action toasts — all as decided.
  `bun test` passes; commit.
