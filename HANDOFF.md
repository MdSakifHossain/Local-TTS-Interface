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

## Voice cloning — step 5 done (upload flow), start at step 6 (preview + delete)

Step 5 is done and committed. The step 5 UX was discussed with the user and
approved this session (simple-English summary, user said "all ok"):

- Voice select shows for models with declared voices **or** `voiceCloning`;
  "Cloned" optgroup lists the library; "Upload voice…" sentinel option opens
  the dialog; chatterbox (no default voice) gets a "Default" option
  (`value=""` → engine default).
- `upload-voice-dialog.tsx`: name + wav/mp3 file picker + the global ≥ 3 s
  hint; success → prepend + auto-select + toast; failure → toast, dialog
  stays open. Library list + selected voice stay local to `InputBox`.
- `docs/frontend.md` updated (typedef list, InputBox voice selector, new
  dialog entry).

Step 6 (preview + delete for cloned voices) UX still needs discussing with
the user before implementation, per the planning session — e.g. where the
play button and delete live (per-row in the Cloned optgroup is not possible
in a native select, so likely a small management popover/dialog or menu next
to the select). Ask the user before writing code.