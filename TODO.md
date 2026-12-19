# TODO.md

> **One session per step.** Steps are deliberately small — a step should fit
> in a short session. When a step is done, tick its `[x]`, update
> `HANDOFF.md`, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md`; proven
> commands in `model-materials/<model>/command.sh`.
>
> **How to run:** the user says e.g. "start step 7" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step.
>
> **Ground rules for every step:** app keeps working, `bun test` passes,
> live smoke test if UI behavior changed, `docs/frontend.md` updated in the
> same session, committed. Never touch `src/components/ui/*` or other
> registry files. Pure-JS convention holds (`// @ts-nocheck`, no TS syntax).
> The settled state-architecture decision (Option B: two focused contexts)
> lives in `docs/decisions.md` "Frontend state architecture".

## Steps

All 12 steps of the frontend refactor plan are done. The plan's settled
decisions live in `docs/decisions.md` "Frontend state architecture". Add
new steps here as `- [ ]` items when the next round of work is planned.