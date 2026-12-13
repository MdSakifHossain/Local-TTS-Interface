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

**Phase B2 done — tiny-voca is onboarded.** Config entry in
`backend/config/models.json`: F32 quant (only quant in the local HF cache;
mmproj is F32 here, unlike Kokoro's F16), voices `M2`/`F2`, default `M2`,
`args: []`, no `lang`. Live smoke test passed: 201 + valid 24 kHz PCM WAV for
both voices, all error paths (404 unknown model, 400 unknown voice / empty
text / bad JSON). **Long-text verified**: linear, no truncation — 127/381/762
words → 31.9/95.0/189.6 s of audio (~0.249 s audio per word, constant);
wall time ~0.003 s/word (~90× realtime) because tiny-voca is single-pass /
non-autoregressive (vocoder-bound: `generation 0.00s + vocoder ~1s`). The
120 s timeout is not the binding constraint for this model — audio size is.
Details in `docs/tiny-voca.md`. `bun test`: 73 pass. Test audio records
cleared via the API (library empty).

Reminder from B1 that still holds: the frontend still calls the removed
start/stop endpoints — stale until Phase C1, deferred by plan (backend-first).

## Open items

- Which quantization(s) to expose for the remaining models (models ship
  several). Kokoro (F32) and tiny-voca (F32) decided. Default for the rest:
  pick one primary quant; extra quants = separate config entries later. See
  `docs/model-backlog.md`.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Note for Phase C: tiny-voca is effectively uncapped (~40k words by
  time), Kokoro caps at ~1400 words — if the UI wants a counter/warning it
  must be per-model. Recorded in `TODO.md` backlog + `backend/README.md`.

## Next step

`TODO.md` → **Phase B3 — Soprano-1.1-80M onboarding** (fixed voice, no voice
flag; special flag `--temp 0`; specs in `docs/model-backlog.md`, proven
command in `void/Soprano-1.1-80M/command.sh`). Same routine: config entry → `bun test` (dummy) → live curl smoke test
(speak + error paths + long-text sanity, record the rate in a new
`docs/soprano.md`) → tick `model-backlog.md` → update this file and
`TODO.md`. Do NOT re-litigate the locked decisions — they are in
`docs/decisions.md`.