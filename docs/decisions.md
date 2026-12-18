# Settled decisions (rationale in HANDOFF history when relevant)

> **Status:** the "Architecture rewrite" decisions below are **implemented**
> — the code is now the one-shot `llama-tts` design and matches these
> decisions. All phases (A: rewrite, B: model onboarding, C: frontend,
> D: quant variants) are complete.

## Architecture rewrite (decided 2026-12-12, implemented in Phase A)

1. **Engine = one-shot `llama-tts`, not persistent `llama-server`.** Each
   generation spawns `llama-tts`, which loads the model, synthesizes, writes a
   WAV, and exits. Rationale: it is the only path that works for all six models
   (chatterbox-multilingual's classifier-free guidance is llama-tts-only per
   llama.cpp's `docs/multimodal/tts.md`); it frees RAM between generations; and
   it eliminates ports, health-polling, and the process lifecycle state machine.
2. **One global FIFO queue — exactly one generation at a time.** Requests wait
   their turn. Unbounded queue + generous timeout for now; a 429 past a queue
   depth is a possible later addition.
3. **Start/stop endpoints removed.** There is no "model running" state anymore.
   `POST /models/:id/speak` = spawn → generate → save → respond. Model status
   is effectively idle/busy only.
4. **Per-model `lang` + flags come from config, mirroring `model-materials/*/command.sh`.**
   Only chatterbox passes `--tts-lang en`; the others pass no lang. Soprano
   needs `--temp 0`. LFM3's Q4_K_M pairs with a Q4_0 mmproj. All model-specific
   behavior stays in config (constraint: "model-specific logic lives in
   config, not code").
5. **Config schema:** `llamaTtsPath` replaces `llamaServerPath`; `port` is
   dropped; per-model `mmprojPath` / `args` / `lang` are added. No migration
   needed — `models.json` does not exist yet.
6. **Rollout in tiers, one model per session.** Tier 1 = Kokoro-82M, tiny-voca,
   Soprano-1.1-80M, LFM3-Audio-2B (Kokoro first, to validate the new path on a
   known model); Tier 2 = chatterbox, ZONOS3-Mini. Backend first; frontend is a
   later phase (Phase C).

## Readiness checks — missing binary/model files (decided 2026-12-16; Steps 1–3 implemented — detection, reporting, speak pre-flight, frontend `alert()`s; delivery mechanism superseded 2026-12-18 — see "Toast notifications" below)

User-confirmed scope; implementation steps live in `TODO.md` ("Readiness
checks"). Settled points:

1. ~~**No toast/notification system.** User-facing feedback for missing pieces
   is the browser's native `alert()` and nothing fancier.~~ **Superseded
   2026-12-18** by "Toast notifications" below — feedback is now shadcn
   toasts. The content rules in #2–#3 are unchanged.
2. **Missing `llama-tts` binary** → an `alert()` that points the user to the
   llama.cpp build page and nothing else. No build-command generation.
3. **Missing model file** → an `alert()` saying the model is not found at the
   path from the config, that the model is unavailable, plus a copy/pasteable
   download command in the standard `llama serve -hf <repo>:<QUANT>` form
   (e.g. `llama serve -hf ggml-org/chatterbox-GGUF:Q8_0`), and a hint to
   check the model path in the config if needed. The command comes from an
   optional per-model config field — it cannot be derived from `modelPath`
   (local cache path with an embedded snapshot hash). The field's quant must
   match the configured model file's quant; the app does not verify that.
4. **Availability is re-checked on every request** (plain fs stats, no
   caching, no startup snapshot) so downloads landing mid-session are picked
   up. "Missing" = not exists or 0 bytes (HF cache stubs). No hashing, no
   exec of the binary.
5. `speak` pre-flights the binary + model files and returns a descriptive
   error (not an opaque 502) before spawning; the audio library and model
   listing keep working when things are missing.

## Toast notifications (decided 2026-12-18; supersedes the `alert()` delivery mechanism of "Readiness checks" #1)

User-facing feedback is shadcn toasts (`ui/toast.tsx` — Base UI toast
manager), mounted once via `<Toaster />` in `main.tsx`, fired through the
thin `notify(type, message, opts)` wrapper in `src/lib/notify.ts`.
Settled points:

1. **Readiness errors are persistent (`timeout: 0`), high-priority error
   toasts** — they replace the blocking `alert()`s, so they never
   auto-dismiss. Content rules unchanged: missing binary → toast linking
   to the llama.cpp build docs (#2); missing model → toast naming the
   model, listing each missing path from `model.missing`, showing
   `model.downloadCommand` as selectable mono text, and the config-paths
   hint (#3). They fire on model selection with `available === false` and
   on a speak 503 (via `App.handleUnavailable`'s re-check flow).
2. **The download command is plain mono text, not the `CommandBlock`.**
   Base UI renders the toast `description` inside a `<p>`, so block-level
   content (the `CommandBlock`'s div/button tree) would be invalid nested
   HTML (React dev nesting warnings). If a richer command display is ever
   wanted, it needs a `ui/toast.tsx` change or a toast `actionProps`
   button — decide before doing either.
3. **Minor action feedback** is default-timeout (5 s) and non-blocking:
   MP3 download failure and clear-chat failure are error toasts; a
   successful clear-chat shows a **success toast** ("All messages and
   generated audio deleted.").
4. **Position is the component default (bottom-right).** Neither the
   shadcn nor the Base UI toast docs expose a placement prop for the
   stacked viewport — it is hardcoded CSS in `ui/toast.tsx` with
   bottom-anchored stacking animations, and `docs/frontend.md` forbids
   hand-editing `src/components/ui/*`. Repositioning is an open question
   for the user (see `HANDOFF.md`).

## Chat interface (decided 2026-12-17; implemented — chat-evolution steps 1–13)

The UI is a long chat thread: you send text (model/voice selected in the
composer), the generated audio appears as the reply. The thread *is* the
history — the old library sheet and audio panel are gone. Settled points:

1. **Persistence stays in the backend.** The audio record gains a `text`
   field — each record is a self-contained turn. No new message entity, no
   frontend-only storage. Old records without `text` render as audio-only
   (no user row).
2. **Layout (option A — flat/alternating):** user bubble `align="end"`,
   audio-reply bubble `align="start"`, oldest at the top. No special actions
   on bubbles except a three-dot menu on replies with **Show command**.
   "Clear all" becomes **Clear chat**.
3. **The command is a stored string** (`record.command` — the spawned
   `llama-tts` argv, same string as the server log line). The live
   keystroke-updated preview is gone. Per reply: three-dot menu →
   "Show command" → `CommandBlock` inside a dialog.
4. **No per-bubble download/delete.** Only **Clear chat** remains
   (`ConfirmDialog` → `DELETE /api/audio`).
5. **Backend untouched by the UI change:** queue/one-shot spawn/status
   polling as-is (`#2`, `#3` above); the API still lists newest-first, the
   thread reverses for display.
6. Chat primitives (`message`, `bubble`, `message-scroller`) installed via
   `bunx --bun shadcn@latest add` from `frontend/` — registry files never
   hand-edited (`docs/frontend.md` rule).

## Scope (user-confirmed 2026-12-12 — don't revisit without asking)

- **English-only, and that is final.** English is the priority; no other
  languages, no language-selection feature.
- **Expose each model's FULL voice list.** The user verified every voice speaks
  perfect English regardless of its name's language hint (`*_hi_*`, `*_te_*`,
  `zf_*`, etc.), so there is no language filtering. This **supersedes** the old
  "the other 26 Kokoro voices deliberately not configured."
- No `speed`, no `raw_prompt`, no streaming in the API.
- No audio GC — delete via API is the cleanup story.
- No hardcoded API-side text-length cap — the 504 timeout is the guard; safe
  length is model-dependent. Revisit only if the UI wants a counter/warning
  (then: optional per-model config field, not code).
- Python banned — don't reintroduce. (The bash voice-sample scripts under
  `model-materials/` are the user's reference material for per-model flags; they are fine
  and must not be deleted.)

## Superseded decisions (old llama-server architecture)

Retired by the rewrite above; kept here so the history is clear:

- ~~Readiness = polling llama-server `GET /health`, not "process spawned".~~
  → one-shot: readiness = process exit code.
- ~~`ProcessManager` takes config directly (not via registry).~~ → replaced by a
  one-shot runner + global queue.
- ~~Log files via manual stream pumping (serialized stdout/stderr).~~ →
  per-invocation stderr capture for diagnostics instead.
- ~~Stale-exit protection in `onExit`.~~ → not needed; the queue serializes.
- ~~Fixed per-model ports from config; dynamic allocation deferred.~~ → no ports
  at all.

## Still-valid decisions (unchanged by the rewrite)

1. `backend/` subfolder; config-driven model registry.
2. argv arrays only — injection-proof by construction.
3. Audio library: `index.json` sidecar, random IDs, sanitized filenames (no
   path traversal). Records carry a `title` derived in `tts/service.js`
   (non-empty lines joined until ≥ `tts.titleMaxChars` chars — config, default
   30 — then capped + `…`); UI shows it as the audio player title, falling back
   to "Speech" for old records.
4. CORS `*` on every response incl. OPTIONS preflight.
5. ~~Liveness indicator = `StatusDot` (`components/status-dot.tsx`).~~
   **Superseded:** the component and its speak-card usage were removed when the
   speak card lost its chrome; busy/queue state is conveyed by the submit
   button label ("Synthesizing…" / "Queued…") and the queue
   `FieldDescription`. The selected model's `/status` payload is still polled
   (see `docs/frontend.md`).