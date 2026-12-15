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

## Current state

**Phases A–C complete** (backend one-shot rewrite, all 6 models onboarded,
frontend updated) — their checklists were removed from `TODO.md`; history is
in git + `docs/`. Six models are live in `backend/config/models.json`, each
with exactly one `modelPath` + one `mmprojPath`.

**Quant audit done this session:** the local HF cache holds extra quants that
the backend never exposed — Soprano Q8_0, LFM3 BF16 + Q8_0, chatterbox BF16,
ZONOS3-Mini BF16 (confirmed against `model-materials/*/command.sh` and
`~/.cache/huggingface/hub/`). Kokoro-82M and tiny-voca are single-quant — no
work needed there. All required mmproj files are already in the cache.

**Verified config-only (user's assumption confirmed):** no hardcoded model ids
anywhere in `backend/src` or `frontend/src` (comments only); `config.js`
accepts any number of entries with unique ids; the frontend renders
`/api/models` dynamically; backend tests use fixtures, not the real
`models.json`. Adding entries to `backend/config/models.json` is the whole
job — models list, `/speak`, `/status`, and the frontend cards adjust
automatically.

Scheduled as **`TODO.md` Phase D (D1–D5)**: one new entry per session, each
with a single small live curl smoke test (one speak → 201 + valid WAV). Full
per-model testing of all variants is deliberately deferred until after D5.

## Next step

**D1 — add the Soprano Q8_0 entry** (id `soprano-q8`) to
`backend/config/models.json`: copy the existing `soprano` entry (same
snapshot dir), swap the model file to `Soprano-1.1-80M-Q8_0.gguf`, keep the
mmproj (`mmproj-Soprano-1.1-80M-F16.gguf`) and `args: ["--temp", "0"]`; then
one small live smoke test. Full spec in `TODO.md` Phase D.