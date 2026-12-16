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

## Current state (planning session, nothing implemented)

The full plan for **readiness checks** ("is the `llama-tts` binary and every
model file actually on disk, and if not, tell the user how to fix it") is in
`TODO.md` under "Readiness checks". Read it first — it has the design sketch,
the step order, and what's already decided (on-demand fs checks, size>0 not
hashing, no exec of the binary, pre-flight 4xx on `speak`, config-field
hints for fix commands).

**Immediate next step: Step 0 — ask the user these open questions, then
record the answers in `docs/decisions.md` before touching code:**

- **Q1 — Where do the fix commands come from?** They can't be derived from
  config paths (local HF cache paths with embedded snapshot hashes aren't
  canonical URLs, and the binary is built from llama.cpp source, not
  downloaded). Proposed: optional config fields — per-model download hint
  (e.g. `download: { repo, files }` or a raw command string) + a config-level
  binary build hint. Need the user's preferred shape/format (`hf download`
  CLI vs plain curl URLs vs raw strings).
- **Q2 — Block `speak` when files are missing** (pre-flight check → clean 4xx
  with guidance) **or let it fail at spawn** (opaque 502)? Recommendation:
  pre-flight.
- **Q3 — Should availability be re-checked on every request** (recommended;
  stats are cheap, catches downloads landing mid-session) **or cached/snapshot
  at startup?**

Facts verified this session: no existence checks exist anywhere today (spawn
failures surface as opaque 502s); `App.tsx` already handles backend-unreachable
with an alert; `command-block.tsx` already has copy-UI worth reusing; config
paths use `~` and must go through `config.js`'s `expandHome`.