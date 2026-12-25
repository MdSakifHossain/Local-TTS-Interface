# TODO.md

> **Atomic flat list.** Steps are one big flat list — no grouping, no
> sub-steps, no ordering constraints beyond the numbers. Each step is as
> small as possible; however many steps a change takes is fine. Every step
> is self-contained and leaves the app working. When a step is done, tick
> its `[x]`, update `HANDOFF.md` only if the next session needs to know
> something, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md` +
> `docs/models/`; live config in `backend/config/models.json`.
>
> **How to run:** the user says e.g. "start step 7" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step — the step description is written so it can be
> executed without re-deriving the design.
>
> **Ground rules for every step:** app keeps working, `bun test` passes,
> live smoke test if UI behavior changed, `docs/frontend.md` updated in the
> same session, committed. Never touch `src/components/ui/*` or other
> registry files. Pure-JS convention holds (`// @ts-nocheck`, no TS syntax).
> The settled state-architecture decision (Option B: two focused contexts)
> lives in `docs/decisions.md` "Frontend state architecture".

---

## Steps

### Voice cloning (chatterbox + ZONOS3; design + open questions in HANDOFF.md)

- [ ] 1. Voice library storage module: `backend/src/voices/library.js`
  mirroring `audio/library.js` — `createVoiceLibrary({ dir })` with
  add/list/get/pathOf/remove, `index.json` sidecar, random ids, sanitized
  filenames, duplicate-name rejection; unit tests in a temp dir. No routes
  yet.
- [ ] 2. Config: top-level `voicesDir` (default `"voices"`, expanded like
  `audioDir`) + per-model `voiceCloning` boolean (default false; non-boolean
  rejected); expose `voiceCloning` in `/api/models` payloads; tests.
- [ ] 3. Voice library routes: `GET /api/voices` (list), `POST /api/voices`
  (multipart name + file; wav/mp3 only; size cap — **ask user, proposed
  25 MB**; duplicate name → 409), `GET /api/voices/:id/file` (stream with
  correct content-type, for preview), `DELETE /api/voices/:id`; wire the
  library into the server like the audio library; tests incl. error paths.
- [ ] 4. `speak` integration: `tts/service.js` resolves a voice-library id
  → cloned mode (`--tts-speaker-file <path>`, **omit `--tts-voice`** — the
  two are mutually exclusive, engine exit 1); 400 when the model lacks
  `voiceCloning` or the speaker file is missing; `buildLlamaTtsArgs` gains
  a speakerFile param; record stores the library id as `voice`; tests with
  the dummy binary.
- [ ] 5. Sample-voice seed — **BLOCKED on user answer** (HANDOFF open
  question 1): seed `Public/nusrat.mp3` as a sample voice and/or test
  fixture; decide commit vs gitignore for `Public/`.
- [ ] 6. Frontend: "Upload voice…" flow + cloned voices in the InputBox
  voice selector, shown only for `voiceCloning` models (upload dialog:
  name + file picker → `POST /api/voices` → refresh; selecting a cloned
  voice sends its id as `voice`); `docs/frontend.md` updated same session.
- [ ] 7. Frontend: preview + delete for cloned voices (play button via
  `/api/voices/:id/file`; `ConfirmDialog` for delete); `docs/frontend.md`
  updated.
- [ ] 8. Docs pass: `backend/README.md` (new endpoints + config fields),
  live smoke test of the full flow (upload → clone-speak on both models,
  happy + error paths), HANDOFF/TODO cleanup.
