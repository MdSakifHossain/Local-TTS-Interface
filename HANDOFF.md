# HANDOFF.md — transitional memory between sessions

Purpose: carry only what the NEXT session needs to continue — current state,
in-flight work, decisions made this session that aren't documented elsewhere,
and the immediate next step.

Rules:

- **Leave this file empty (just this header) when there is nothing to hand
  over.** A fresh session reads it and moves on.
- No git commit history, no settled rules/decisions — those live in
  `AGENTS.md` and `docs/`. Task lists live in `TODO.md`.
- Update it on the fly when starting significant work, not only at session end.

---

## Current state

**2026-12-12 — architecture rewrite planned, NOT started.** The code is still
the old design (persistent `llama-server` + start/stop + health-polling +
per-model ports). This session **locked the new architecture** (full rationale
in `docs/decisions.md`, "Architecture rewrite") but made **no code changes**.
`backend/config/models.json` does not exist yet (only `models.example.json`).

New architecture in one line: **one-shot `llama-tts` per generation, one global
FIFO queue (one generation at a time), no start/stop endpoints.** Backend first;
frontend deferred to its own phase.

## Open items (decide during the relevant step)

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.

## Next step

`TODO.md` → **Phase A1** (llama-tts argv builder). Work the phases in order,
**one session per step**, check items off in `TODO.md`, and update this file.
Do NOT re-litigate the locked decisions — they are in `docs/decisions.md`.