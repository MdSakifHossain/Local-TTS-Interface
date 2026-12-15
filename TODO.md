# TODO.md

> **One session per step.** When a step is done, tick its `[x]` and update
> `HANDOFF.md` (current state + next step). Locked decisions live in
> `docs/decisions.md` — do not re-litigate them. Per-model specs (model file,
> mmproj, voice count, flags) are in `docs/model-backlog.md`; the exact proven
> commands are in `model-materials/<model>/command.sh`.

(Phases A–C — backend rewrite, model onboarding, frontend — are complete;
their checklists were removed. History lives in git and `docs/`.)

## Phase D — Quant variants (one entry per session)

Audit finding: every model in `backend/config/models.json` exposes exactly one
quant, but the local HF cache holds more quants that were never wired in
(verified against `model-materials/*/command.sh` + the cache). **Verified
config-only:** no hardcoded model ids in `backend/src` or `frontend/src`
(comments only), `config.js` accepts any number of entries with unique ids,
the frontend renders `/api/models` dynamically, and backend tests use
fixtures — so the backend adjusts automatically once an entry is added.

Each step: add ONE entry to `backend/config/models.json` by copying the
existing entry for that model (same snapshot dir) and swapping the quant
files — keep `voices` / `defaultVoice` / `args` / `lang` from it. Naming
convention (user-set, applies to every entry): id = `<model>-<model_quant>-<mmproj_quant>`
(quants as in the filenames, lowercased), displayName = `<Model>
(<model_quant>, <mmproj_quant>)` — e.g. `soprano-q8_0-f16` /
`Soprano-1.1-80M (Q8_0, F16)`. Both soprano entries already follow it. Then run
`bun test` (dummy fixtures) and **one small live curl smoke test** (single
speak → 201 + valid WAV). No deep per-model testing per step — a full testing
pass over all variants happens after D5 (deliberately deferred).

- [x] **D1 — Soprano Q8_0.** Entry `soprano-q8_0-f16` added (copied the
      `soprano` entry, model `Soprano-1.1-80M-Q8_0.gguf`, mmproj unchanged
      (`mmproj-Soprano-1.1-80M-F16.gguf`), kept `args: ["--temp", "0"]`);
      F32 entry renamed to `soprano-f32-f16` per the naming convention.
      Live smoke test passed.
- [x] **D2 — LFM3 BF16.** Entry `lfm3-bf16-bf16` added (copied the
      `lfm3-q4_k_m-q4_0` entry, model `LFM3-Audio-2B-BF16.gguf` +
      `mmproj-LFM3-Audio-2B-BF16.gguf` — mmproj matches the quant, voices
      `male`/`female`, default `male`). Live smoke test passed (speak → 201,
      valid 16-bit mono 24 kHz WAV; record deleted afterwards).
- [x] **D3 — LFM3 Q8_0.** Entry `lfm3-q8_0-q8_0` added (copied the
      `lfm3-q4_k_m-q4_0` entry, model `LFM3-Audio-2B-Q8_0.gguf` +
      `mmproj-LFM3-Audio-2B-Q8_0.gguf`, voices `male`/`female`, default
      `male`). Live smoke test passed (speak → 201, valid 16-bit mono
      24 kHz WAV; record deleted afterwards). Pulled into the D2 session
      at the user's request — all 3 LFM3 quants now wired in.
- [x] **D4 — chatterbox BF16.** Entry `chatterbox-bf16-f16` added (copied
      the `chatterbox-q8_0-f16` entry, model `chatterbox-BF16.gguf`, mmproj
      unchanged (`mmproj-chatterbox-F16.gguf`), kept `lang: "en"`). Live
      smoke test passed (speak → 201, valid 16-bit mono 24 kHz WAV; record
      deleted afterwards).
- [x] **D5 — ZONOS3-Mini BF16.** Entry `zonos3-bf16-f32` added (copied the
      `zonos3-q8_0-f32` entry, model `ZONOS3-Mini-BF16.gguf`, mmproj unchanged
      (`mmproj-ZONOS3-Mini-F32.gguf`), kept the 27-voice list + default
      `Savannah_en-American_F_1`). Live smoke test passed (speak → 201, valid
      16-bit mono 44.1 kHz WAV; record deleted afterwards).

After D5: full testing pass over every model/quant variant (user-scheduled —
not before; then any other work).

## Backlog (not scheduled)

- Audio GC / max-library-size policy.
- Startup config check that reports a missing model file clearly.
- API-side text-length guard — decided against a hardcoded word cap (the 504
  timeout is the guard; safe length is model-dependent). Revisit if the UI
  ever wants a counter/warning; then the shape is an optional per-model
  config field, not code.