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

**Phase B4 done — LFM3-Audio-2B is onboarded (Tier 1 complete).** Config entry
in `backend/config/models.json`: Q4_K_M quant + `mmproj-…-Q4_0.gguf` (the
naming exception — Q4_K_M pairs with the Q4_0 mmproj), voices `male`/`female`
(default `male`), no special flags, no `lang`. Live smoke test passed: 201 +
valid 24 kHz mono PCM WAV for both voices, error paths (404 unknown model,
400 empty text / bad JSON / unknown voice). Long-text: 625 words → clean 201,
no hard cap (unlike Soprano); ~0.03 s/word marginal + ~4 s warm load, so the
120 s timeout gives a ~3500+ word ceiling — effectively uncapped. Details in
`docs/lfm3.md`. `bun test`: 73 pass. Test audio records cleared via the API
(library empty).

Reminder from B1 that still holds: the frontend still calls the removed
start/stop endpoints — stale until Phase C1, deferred by plan (backend-first).

## Open items

- Which quantization(s) to expose for the remaining models (models ship
  several). Kokoro (F32), tiny-voca (F32), Soprano (F32), LFM3 (Q4_K_M)
  decided. Default for the rest: pick one primary quant; extra quants =
  separate config entries later. See `docs/model-backlog.md`.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Note for Phase C: safe length is very model-dependent — tiny-voca is
  effectively uncapped (~40k words by time), Kokoro caps at ~1400 words (by
  time), LFM3 effectively uncapped (~3500+ words by time), **Soprano
  hard-caps at ~277 words (502 beyond, token-based, not a timeout)** — if the
  UI wants a counter/warning it must be per-model. Recorded in `TODO.md`
  backlog + `backend/README.md`.

## Next step

`TODO.md` → **Phase B5 — chatterbox onboarding** (`--tts-lang en`; default
voice, no `voices` list; quants in cache: BF16 / Q8_0; mmproj is fixed F16 —
specs in `docs/model-backlog.md`, proven command in
`model-materials/chatterbox/command.sh`, metadata in
`model-materials/chatterbox/props.json`). Same routine: config entry →
`bun test` (dummy) → live curl smoke test (speak + error paths + long-text
sanity, record the rate in a new `docs/chatterbox.md`) → tick
`model-backlog.md` → update this file and `TODO.md`. Note: chatterbox is the
**only** model that passes `--tts-lang en` (via config `lang`). Do NOT
re-litigate the locked decisions — they are in `docs/decisions.md`.