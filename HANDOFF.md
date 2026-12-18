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

**Open question for the user — toast position (asked 2026-12-18).** The toast
system is in and working (all native `alert()`s replaced; see
`docs/decisions.md` "Toast notifications"), but it sits at the component
default **bottom-right**, which overlaps the bottom-pinned speak composer's
right side. Neither the shadcn nor the Base UI docs expose a placement prop
for the stacked viewport — bottom-right is hardcoded CSS in
`src/components/ui/toast.tsx` (`ToastViewport` classes + bottom-anchored
stacking transforms on `Toast`), and `docs/frontend.md` forbids hand-editing
`src/components/ui/*`. A pure CSS override won't work cleanly (the stacking
animations assume bottom anchoring). Options to put to the user: keep the
default / approve a one-off edit to `ui/toast.tsx` / user provides placement
docs. Also pending: the missing-model toast shows the download command as mono
text because the `CommandBlock` can't live in a toast `description` (rendered
inside a `<p>`); if a richer command display is wanted, discuss before
touching `ui/`.