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
>
> **Ground rules for every step:** app keeps working, `bun test` passes,
> live smoke test if UI behavior changed, `docs/frontend.md` updated in the
> same session, committed. Never touch `src/components/ui/*` or other
> registry files. Pure-JS convention holds (`// @ts-nocheck`, no TS syntax).
> The settled state-architecture decision (Option B: two focused contexts)
> lives in `docs/decisions.md` "Frontend state architecture".

## Steps

- [x] **Step 1 — Move `voice` into SpeakCard.** Delete App's `voice` state + model-change reset effect and the `voice`/`onVoiceChange` props; SpeakCard owns `voice` via `useState`, initialized from `model.defaultVoice ?? model.voices?.[0] ?? ""` — `key={selected.id}` already remounts it on model change, so the reset is free.
- [x] **Step 2 — Poll model status inside SpeakCard.** New `hooks/use-model-status.ts`: `useModelStatus(modelId)` polls `getModelStatus(modelId)` every 2 s (cancelled-flag cleanup, best-effort catch) and returns the payload or null. SpeakCard calls it with `model.id`; delete App's `status` state, polling effect, `STATUS_POLL_MS`, and the `status?.model === selected.id` guard; drop the `status` prop. Side effect: the 2 s poll no longer re-renders the whole tree (ChatThread included).
- [x] **Step 3 — One `pending` state instead of `generating` + `pendingText`.** App holds a single `pending` (`{ text } | null`); SpeakCard drops `onSpeakingChange` and instead calls `onSubmit(text)` at submit start and `onDone()` in `finally`; App sets/clears `pending` accordingly. ChatThread's `pending` prop stays as-is for now.
- [x] **Step 4 — Move readiness toasts into `lib/readiness.tsx`.** Pure move of `notifyMissingBinary`, `notifyMissingModel`, and `LLAMA_CPP_BUILD_URL` out of `App.tsx`; App imports them. No behavior change. (`.tsx` not `.ts` — the toasts return JSX.)
- [x] **Step 5 — Add `BackendProvider` + `useBackend` context.** Follow the `hooks/use-audio-config.tsx` pattern (provider + hook in one file). Owns: `health`, `models`, `selectedId` + setter, `backendError`, `refresh()` (Promise.all), derived `selected`. Mount it in `main.tsx` next to `ThemeProvider`. App consumes `useBackend()`: delete those states + `refresh` + `selected` derivation; the availability toast effect stays in App (reads `selected` from context); `handleUnavailable` reuses the context `refresh` (removes its duplicated inline fetch).
- [x] **Step 6 — Add `ChatProvider` + `useChat` context owning audio records.** Owns `records`, `loading`, `count` (derived), `refresh()`, and the initial-fetch effect (moved out of ChatThread). ChatThread consumes records directly: delete the `refreshKey` prop, internal fetch effect, and `onCountChange` prop + effect. App deletes `audioKey` + `recordCount`; the trash button (and Ctrl+Shift+D) gate on `count` from context; `onGenerated` and `handleClear` call `chat.refresh()`. `pending` still flows through App props in this step (moves in step 7).
- [x] **Step 7 — Move `pending` into ChatProvider.** ChatProvider also owns `pending` + `setPending`/`clearPending`. ChatThread consumes `pending` from context (drop the prop); SpeakCard calls the context on submit/finally, so App's `onSubmit`/`onDone` relay and its `pending` state disappear.
- [x] **Step 8 — Add a small composer context (`useComposer`: `text`, `setText`, focus token).** Replaces the `getElementById("speak-text")` + `setTimeout(0)` hack: SpeakCard focuses the textarea via an effect when the focus token changes; ChatThread's "Edit prompt" calls `setText` + bumps the token (drop the `onEditPrompt` prop); App deletes its `text` state + `handleEditPrompt`; SpeakCard consumes `text` from context (drop `text`/`onTextChange` props).
- [x] **Step 9 — Split `chat-thread.tsx` (503 lines).** Extract the per-record turn (user row + reply row + both three-dot menus) into a `MessageRow` component; keep the shared player logic in ChatThread. Move the 20-line header prose comment into `docs/frontend.md` (it's mostly documented there already). No behavior change. Done: `MessageRow` (`src/components/message-row.tsx`) takes `record` / `player` / `active` / `onTogglePlay` / `onShowCommand` and owns `IDLE_PLAYER` + `downloadAudio`; ChatThread keeps the shared player, dialog, loading/empty states, and pending placeholder; header comment verified as covered by `docs/frontend.md` and replaced with a short pointer.
- [x] **Step 10 — Add an error boundary.** Done: `ErrorBoundary` (`src/components/error-boundary.tsx`) — class component (the only class in the codebase; React requires a class for `componentDidCatch`) with a friendly fallback (destructive `Alert`: "Something went wrong" + data-is-safe note + mono error message + Reload button; full stack logged to console). Mounted twice: around the provider tree + `<App />` in `main.tsx`, and around `<ChatThread />` in `App.tsx` (a chat-only crash degrades to the fallback in the thread area; header + composer keep working). Verified with headless Chromium (`--headless --dump-dom`): normal render OK; ChatThread throw → fallback while shell stays; App throw → full-page fallback. Build + `bun test` (99 pass); `docs/frontend.md` bullet added.
- [x] **Step 11 — (Optional — ask the user first) JSDoc typedefs for API shapes.** Done: `Model` / `ModelStatus` / `AudioRecord` typedefs + `@returns` annotations in `src/lib/api.ts` (shapes verified against the backend routes/library code); comments only, `tsc -b` + build + `bun test` (99 pass) pass; `docs/frontend.md` bullet added. User said "start step 11" — treated as the opt-in.
- [ ] **Step 12 — Final docs pass.** Rewrite the parts of `docs/frontend.md` that drifted across steps 1–10 so it matches the code exactly (AGENTS.md: docs that contradict code are wrong).