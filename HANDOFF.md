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

**Phase B5 done — chatterbox is onboarded (Tier 1 complete, Tier 2 started).**
Config entry in `backend/config/models.json`: Q8_0 quant + fixed
`mmproj-chatterbox-F16.gguf`, config `lang: "en"` (the only model that passes
`--tts-lang en`), no `voices` list (fixed `default` voice; llama-tts
auto-picks it when no `--tts-voice` is given). Live smoke test passed: 201 +
valid 24 kHz mono PCM WAV, error paths (404 unknown model, 400 empty text /
bad JSON), `/status` `{busy, queue}` mid-generation. Two findings recorded in
`docs/chatterbox.md`: **hard audio cap 512 frames ≈ 20.5 s** (llama.cpp base
`max_frames()` — longer text silently truncated, verified at 307 words) and
**unknown voice → 502** (llama-tts validates the voice and exits 1 — unlike
Soprano, where passing a voice was a no-op). Per the user, deep per-model
testing (rates, limits, quality) is **deferred to Phase C** — B5 was
config-in + basic sanity only. `bun test`: 73 pass. Test audio records
cleared via the API (library empty); backend stopped.

Reminder from B1 that still holds: the frontend still calls the removed
start/stop endpoints — stale until Phase C1, deferred by plan (backend-first).

## Open items

- Which quantization(s) to expose for the remaining models (models ship
  several). Kokoro (F32), tiny-voca (F32), Soprano (F32), LFM3 (Q4_K_M),
  chatterbox (Q8_0) decided. Default for the rest: pick one primary quant;
  extra quants = separate config entries later. See `docs/model-backlog.md`.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Note for Phase C: safe length is very model-dependent — tiny-voca is
  effectively uncapped (~40k words by time), Kokoro caps at ~1400 words (by
  time), LFM3 effectively uncapped (~3500+ words by time), **Soprano
  hard-caps at ~277 words (502 beyond, token-based)**, **chatterbox
  hard-caps at 512 audio frames ≈ 20.5 s of audio (~300 words by time, but
  the frame cap bites first for dense text — silent truncation, not an
  error)** — if the UI wants a counter/warning it must be per-model.
  Recorded in `TODO.md` backlog + `backend/README.md`.

## Next step

`TODO.md` → **Phase B6 — ZONOS3-Mini onboarding** (last model; 27 voices —
expose the full list from `model-materials/ZONOS3-Mini/props.json`; quants in
cache: BF16 / Q8_0; mmproj is fixed F32 — specs in `docs/model-backlog.md`,
proven command in `model-materials/ZONOS3-Mini/command.sh`). Same routine:
config entry → `bun test` (dummy) → live curl smoke test (speak + error
paths) → tick `model-backlog.md` → update this file and `TODO.md`. Keep deep
per-model testing out of it (deferred to Phase C per user). One thing to
sanity-check (not deep-test): long-text behavior — chatterbox hit llama.cpp's
base 512-frame audio cap (~20.5 s, silent truncation); ZONOS3's pipeline has
an internal 2000-frame constant but does NOT override the virtual
`max_frames()` (base 512 applies) — verify what a long ZONOS3 generation
actually produces. Do NOT re-litigate the locked decisions — they are in
`docs/decisions.md`.