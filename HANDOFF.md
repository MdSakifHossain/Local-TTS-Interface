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

**Current state (2026-12-13 session):** planning only — no code changed. The
plan to evolve the UI into a chat interface is fully specced in `TODO.md`
("Planned: evolve the UI into a chat interface") as a flat list of 14 small
steps. All open questions were answered by the user this session:
backend-persisted `text` on audio records, shadcn chat primitives installed
via CLI, flat/alternating layout (option A), no per-bubble actions except a
three-dot "Show command" menu → dialog with `CommandBlock` showing the stored
`record.command` string (live preview removed), "Clear all" renamed to "Clear
chat", no per-message download/delete.

**Next step:** TODO.md step 1 (backend: `library.js` `save()` accepts `text`).