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

**Phase A complete (A1–A7). Docs are in sync with the one-shot `llama-tts`
code; 73 tests pass. Next up: Phase B1 (Kokoro onboarding).**

- A7 docs sweep done: `backend/README.md` config example fixed (`"lang": null`
  is rejected by `optionalString` — omit the field instead); `environment.md`
  (llama-server "present but unused", Kokoro 9940 port retired); `kokoro.md`
  rewritten (54 voices per scope decision, no `--tts-lang` for Kokoro,
  llama-tts has **no text chunking** — verified in llama.cpp `tools/tts/tts.cpp`;
  the old 510-phoneme auto-split was llama-server-only); `constraints.md`
  (409 gone from expected errors → 400/404/502/504); `decisions.md` status
  header flipped to "implemented". `commands.md` was already accurate.

## Open items

- Which quantization(s) to expose per model (models ship several). Default:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- Kokoro long-text behavior on the one-shot path is unverified (llama-tts does
  no chunking) — check during B1.
- The frontend still calls the removed start/stop endpoints (`api.ts`
  startModel/stopModel, `model-card.tsx` process-state UI) and reads `port` —
  stale until Phase C1, deferred by plan (backend-first). It doesn't crash;
  buttons just 404.

## Next step

`TODO.md` → **Phase B1 — Kokoro-82M onboarding**: add the model to
`config/models.json` (specs in `docs/model-backlog.md`, proven command in
`void/Kokoro-82M/command.sh`), pick the quantization, `bun test` (dummy), then
a real `curl` smoke test (speak + 400/404 paths + long-text check). Tick the
model off in `model-backlog.md` when done. One session per step; update this
file and `TODO.md` as you go. Do NOT re-litigate the locked decisions —
they are in `docs/decisions.md`.