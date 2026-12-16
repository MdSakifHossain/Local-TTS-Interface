# TODO.md

> **One session per step.** Steps are deliberately small — a step should fit
> in a short session. When a step is done, tick its `[x]`, update
> `HANDOFF.md`, and commit. Locked decisions live in `docs/decisions.md` — do
> not re-litigate them. Per-model specs are in `docs/model-backlog.md`; proven
> commands in `model-materials/<model>/command.sh`.
>
> **How to run:** the user says e.g. "start step 7" (or "continue" = next
> unticked step). The agent reads `AGENTS.md`, `HANDOFF.md`, and this file,
> then does exactly that step.

## Planned: evolve the UI into a chat interface

**Goal:** the app becomes a long chat thread — you send text (model/voice
selected in the composer), the generated audio appears as the reply. The
thread *is* the history; the library sheet goes away. Flat/alternating layout:
user bubble `align="end"`, audio reply bubble `align="start"`, oldest at top.
No special actions on bubbles except a three-dot menu on replies with **Show
command**. "Clear all" becomes **Clear chat**.

**Settled (not yet in docs/decisions.md):**

- Persistence stays in the backend. The audio record gains a `text` field —
  each record is a self-contained turn. No new message entity, no
  frontend-only storage. Old records without `text` render as audio-only.
- Chat primitives installed via `bunx --bun shadcn@latest add` from
  `frontend/`; registry files never hand-edited (docs/frontend.md rule).
- The command is a **stored string** (`record.command`). The live
  keystroke-updated preview goes away. Per reply: three-dot menu → "Show
  command" → `CommandBlock` inside a dialog.
- No per-bubble download/delete. Only **Clear chat** remains (ConfirmDialog,
  `DELETE /api/audio`).
- Backend queue/one-shot spawn/status polling untouched. API still lists
  newest-first; the thread reverses for display.

### Steps

- [x] **Step 1** — Backend: `library.js` `save()` accepts `text` and stores
  it on the record. (`backend/src/audio/library.js`)
- [ ] **Step 2** — Backend: thread `text` through the speak path —
  `routes.js` → `tts/service.js` → library save.
- [ ] **Step 3** — Backend: tests for the `text` field
  (`audio-library.test.js`, `routes.test.js`, `e2e.test.js`); `bun test`
  passes.
- [ ] **Step 4** — Backend: document `text` on the record + speak endpoint in
  `backend/README.md`.
- [ ] **Step 5** — Frontend: install chat primitives from `frontend/`:
  `bunx --bun shadcn@latest add message bubble message-scroller`.
- [ ] **Step 6** — Frontend: review the added registry files, fix any
  hardcoded import paths (shadcn skill workflow).
- [ ] **Step 7** — Frontend: chat thread component — fetch `GET /api/audio`,
  reverse to oldest-first, render alternating `Message` rows (user text +
  model/voice/time meta; reply row still placeholder). Follow
  `rules/chat.md`: `MessageScrollerItem` per row, `MessageScrollerButton`.
- [ ] **Step 8** — Frontend: reply bubble holds a compact audio player; one
  shared `useAudioPlayer` controller (pattern from old `library-sheet.tsx`)
  so only one clip plays at a time.
- [ ] **Step 9** — Frontend: pending "Synthesizing…" placeholder reply bubble
  while generating (no streaming — reply pops in on completion).
- [ ] **Step 10** — Frontend: wire the thread into `App.tsx`; remove
  `AudioPanel` and `LibrarySheet`; drop command-preview props/wiring. Keep
  busy/queue polling, readiness `alert()` flows, backend-unreachable Alert.
- [ ] **Step 11** — Frontend: three-dot menu (DropdownMenu) on each reply →
  "Show command" → dialog rendering `CommandBlock` with `record.command`.
- [ ] **Step 12** — Frontend: "Clear chat" button (header) → `ConfirmDialog`
  → `clearAudio()` → refresh thread.
- [ ] **Step 13** — Smoke test: live curl for speak-with-text and clear
  (happy + error paths).
- [ ] **Step 14** — Docs: update `docs/frontend.md` and `docs/decisions.md`
  (chat-history decision, option A layout, stored-command-string decision);
  update `HANDOFF.md`/`TODO.md`; commit.