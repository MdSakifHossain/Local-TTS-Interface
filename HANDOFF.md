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

**Phase C1 done — the frontend matches the one-shot backend.** `startModel` /
`stopModel` are gone from `lib/api.ts` (now `getModelStatus`); model cards are
plain selectors (click/keyboard, selected ring, first model default) in a
responsive grid; a single SpeakCard handles the selected model with one
"Generate" action, a `StatusDot` (`generating`/`idle`) in its title, and a
queue hint while the request waits behind another model. The 409 error branch
is gone. `docs/frontend.md` + `docs/decisions.md` #5 updated to match.
`bun test`: 73 pass; `tsc --noEmit` + `vite build` clean; eslint unchanged
(17 pre-existing errors, all `@ts-nocheck` / `set-state-in-effect` patterns
that predate this work). Verified with a headless-Chromium render (6 cards,
default selection, no console errors) and a live `/speak` 201 — test record
deleted afterwards. Backend and dev servers stopped, ports 3100/5199 free.

## Open items

- API-side text-length cap: decided against for now — the 504 timeout is the
  guard. Safe length is very model-dependent (tiny-voca ~uncapped, Kokoro
  ~1400 words, LFM3 ~uncapped, Soprano hard-caps ~277 words → 502, chatterbox
  hard-caps ~20.5 s silent truncation, ZONOS3 suspected truncation — see
  `docs/zonos3.md`). If the UI wants a counter/warning it must be per-model.
- `frontend/public/sfx/activation.wav` + `game-over.mp3` are now unused (they
  keyed off the removed process states); left in place, not deleted.

## Next step

`TODO.md` Phase C has no further items. The remaining Phase C work the user
asked for is **full per-model testing** (generation rates, text caps, output
quality) — including resolving the ZONOS3 long-text truncation question. There
are no TODO entries for it yet; agree the plan/scope with the user before
starting. Locked decisions are in `docs/decisions.md` — do not re-litigate.