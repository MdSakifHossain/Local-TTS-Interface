# TODO.md

> **One session per step.** When a step is done, tick its `[x]` and update
> `HANDOFF.md` (current state + next step). Locked decisions live in
> `docs/decisions.md` — do not re-litigate them. Per-model specs (model file,
> mmproj, voice count, flags) are in `docs/model-backlog.md`; the exact proven
> commands are in `model-materials/<model>/command.sh`.

## Planned: evolve the UI into a chat interface

**Goal:** the app becomes a long chat thread — you send text (with model/voice
selected in the composer), the generated audio appears as the reply. The thread
*is* the history; the library sheet goes away. Flat/alternating layout
(option A): user bubble `align="end"`, audio reply bubble `align="start"`,
stacked in order. No special actions on bubbles except a three-dot menu on
replies with **Show command**. "Clear all" becomes **Clear chat**.

**Settled this session (not yet in docs/decisions.md):**

- Persistence stays in the backend. The audio record gains a `text` field —
  each record is a self-contained turn (your text + its audio reply). No new
  message entity, no frontend-only storage. Old records without `text` render
  as audio-only (backward compatible, no migration).
- Chat primitives (`message`, `bubble`, `message-scroller`) are installed via
  `bunx --bun shadcn@latest add` from `frontend/` — registry files are never
  hand-edited (docs/frontend.md rule).
- The command is a **stored string** (`record.command`, already saved by the
  backend). The live keystroke-updated preview goes away. Per reply: three-dot
  menu → "Show command" → `CommandBlock` rendered inside a dialog.
- No per-bubble download/delete. Individual audio removal disappears; only
  **Clear chat** remains (ConfirmDialog, calls `DELETE /api/audio`).
- Backend queue/one-shot spawn/status polling are untouched.

### Step 1 — backend: store `text` on audio records

- [ ] `backend/src/audio/library.js`: `save()` accepts `text`, stores it on
      the record (between `voice` and `title` is fine).
- [ ] `backend/src/http/routes.js`: pass `text` from the speak body into
      `ttsService.speak` → library save (thread it through
      `backend/src/tts/service.js` if it constructs the save call).
- [ ] Tests: `audio-library.test.js`, `routes.test.js`, `e2e.test.js` cover
      the new field; `bun test` passes.
- [ ] `backend/README.md`: document `text` on the record + speak endpoint.

### Step 2 — frontend: install chat primitives

- [ ] From `frontend/`: `bunx --bun shadcn@latest add message bubble
      message-scroller` (pulls whatever they depend on, e.g. the scroller
      hooks). Read the added files; fix any hardcoded import paths per the
      shadcn skill workflow. Follow `rules/chat.md`: every row wrapped in
      `MessageScrollerItem`, `MessageScrollerButton` inside the scroller, no
      hand-rolled scroll/stick-to-bottom logic.

### Step 3 — frontend: chat thread UI

- [ ] New thread component: `GET /api/audio` (now oldest→newest for display —
      backend lists newest-first; reverse for the thread) rendered as
      alternating `Message` rows. User row = text + model/voice/time meta;
      reply row = compact audio player inside a `Bubble`.
- [ ] One shared `useAudioPlayer` controller (pattern from the old
      `library-sheet.tsx`) so only one clip plays at a time.
- [ ] Pending state: while generating, a "Synthesizing…" placeholder reply
      bubble at the bottom (no streaming — reply pops in on completion).
- [ ] Remove `AudioPanel` latest-record card and `LibrarySheet`; keep
      `speak-card.tsx` composer (drop command-preview props/wiring from
      `App.tsx`).
- [ ] Per-reply three-dot menu (DropdownMenu) → "Show command" → dialog with
      `CommandBlock` showing `record.command`.
- [ ] "Clear chat" button (header) → `ConfirmDialog` → `clearAudio()` →
      refresh thread.
- [ ] Keep: busy/queue polling + indicator, readiness `alert()` flows,
      backend-unreachable Alert.

### Step 4 — docs, smoke test, commit

- [ ] Live curl smoke test (happy + error paths) for speak-with-text and
      clear.
- [ ] Update `docs/frontend.md` (thread replaces panel/sheet, command dialog,
      clear chat), `docs/decisions.md` (chat-history decision, option A
      layout, stored-command-string decision), `HANDOFF.md`, `TODO.md`.
- [ ] `bun test` passes; commit.