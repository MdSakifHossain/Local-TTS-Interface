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

**Phase B done — all 6 models onboarded.** B6 (ZONOS3-Mini) finished: Q8_0
quant + fixed F32 mmproj, full 27-voice list (default
`Savannah_en-American_F_1`), no special flags, 44.1 kHz output. Live smoke test
passed (201 + valid WAV for default + non-English voice, 400/404 error paths,
`/status` busy/queue). One sanity finding: 1440 words → 201 but only 33.5 s of
audio — **suspected silent truncation like chatterbox** (unconfirmed; per user,
full per-model testing is deferred to Phase C — frontend work). `bun test`: 73
pass. Test audio records cleared; backend stopped.

Reminder from B1 that still holds: the frontend still calls the removed
start/stop endpoints — stale until Phase C1.

## Open items

- Which quantization(s) to expose for remaining models — all decided now
  (Kokoro F32, tiny-voca F32, Soprano F32, LFM3 Q4_K_M, chatterbox Q8_0,
  ZONOS3 Q8_0). Extra quants = separate config entries later.
- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Safe length is very model-dependent (tiny-voca ~uncapped, Kokoro
  ~1400 words, LFM3 ~uncapped, Soprano hard-caps ~277 words → 502, chatterbox
  hard-caps ~20.5 s silent truncation, ZONOS3 suspected truncation — see
  `docs/zonos3.md`). If the UI wants a counter/warning it must be per-model.

## Next step

`TODO.md` → **Phase C1** (first frontend step): drop the start/stop UI, single
"generate" action + busy/queue indicator wired to `/speak`. Full per-model
testing (rates, caps, quality) happens in Phase C per user — including
resolving the ZONOS3 long-text truncation question. Locked decisions are in
`docs/decisions.md` — do not re-litigate.