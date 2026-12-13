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

**Phase B3 done — Soprano-1.1-80M is onboarded.** Config entry in
`backend/config/models.json`: F32 quant, fixed voice (no `voices` /
`defaultVoice` — the model has one built-in voice, no `--tts-voice` flag),
`args: ["--temp", "0"]` (deterministic output — verified byte-identical WAVs
across runs), no `lang`. Live smoke test passed: 201 + valid 32 kHz mono PCM
WAV (note: 32 kHz, unlike tiny-voca's 24 kHz), error paths (404 unknown model,
400 empty text / bad JSON, 502 over-cap text), voice-passed edge case (201 but
no-op). **Hard text cap ~277 words** — `llama-tts` 502s beyond it ("prompt
does not fit in the context"); `-c 1024` does not raise it, so it's a pipeline
limit, not config. ~8× realtime, ~32 ms/word (127 words → 32.7 s audio in
4.06 s wall). Details in `docs/soprano.md`. `bun test`: 73 pass. Test audio
records cleared via the API (library empty).

Reminder from B1 that still holds: the frontend still calls the removed
start/stop endpoints — stale until Phase C1, deferred by plan (backend-first).

## Open items

- Which quantization(s) to expose for the remaining models (models ship
  several). Kokoro (F32), tiny-voca (F32), Soprano (F32) decided. Default for
  the rest: pick one primary quant; extra quants = separate config entries
  later. See `docs/model-backlog.md`.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Note for Phase C: safe length is very model-dependent — tiny-voca is
  effectively uncapped (~40k words by time), Kokoro caps at ~1400 words (by
  time), **Soprano hard-caps at ~277 words (502 beyond, token-based, not a
  timeout)** — if the UI wants a counter/warning it must be per-model.
  Recorded in `TODO.md` backlog + `backend/README.md`.

## Next step

`TODO.md` → **Phase B4 — LFM3-Audio-2B onboarding** (male / female voices;
Q4_K_M pairs with a Q4_0 mmproj — note the mmproj naming rule in
`docs/model-backlog.md`; specs there, proven command in
`model-materials/LFM3-Audio-2B/command.sh`, metadata in `model-materials/LFM3-Audio-2B/props.json`).
Same routine: config entry → `bun test` (dummy) → live curl smoke test (speak +
error paths + long-text sanity, record the rate in a new `docs/lfm3.md`) →
tick `model-backlog.md` → update this file and `TODO.md`. Do NOT re-litigate
the locked decisions — they are in `docs/decisions.md`.