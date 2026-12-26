// @ts-nocheck
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Field, FieldDescription } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/components/ui/native-select"
import { ManageVoicesDialog } from "@/components/manage-voices-dialog"
import { useBackend } from "@/hooks/use-backend"
import { useChat } from "@/hooks/use-chat"
import { useComposer } from "@/hooks/use-composer"
import { useModelStatus } from "@/hooks/use-model-status"
import { listVoices, speakModel } from "@/lib/api"
import { notify } from "@/lib/notify"
import {
  showMissingBinaryDialog,
  showMissingModelDialog,
} from "@/lib/readiness"
import { SendHorizonal } from "lucide-react"
import { useEffect, useRef, useState } from "react"

// Sentinel option in the voice select that isn't a voice — picking it opens
// the manage-voices dialog (the controlled select snaps back to the real
// value).
const MANAGE_VOICES = "__manage__"

export function InputBox() {
  // Model list, current model, selection setter, and the health/models
  // refresh come from BackendProvider — no props. App remounts us via
  // key={selected.id} on model change.
  const {
    models,
    selected: model,
    setSelectedId,
    refresh: refreshBackend,
  } = useBackend()
  const { setPending, clearPending, refresh: refreshChat } = useChat()
  // The draft text lives in ComposerProvider (one shared draft, so switching
  // models keeps what was typed); `focusToken` is how "Edit prompt" asks us
  // to take focus (docs/decisions.md "Frontend state architecture" step 8).
  const { text, setText, focusToken } = useComposer()
  const textareaRef = useRef(null)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null) // { message, status }
  // Voice is owned here and initialized from the model default; App's
  // `key={selected.id}` remounts us on model change, so no reset effect.
  // A cloned-voice library id is a valid value too — speak resolves it.
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )

  // Cloned-voice library: fetched on mount for voice-cloning models
  // (best-effort — a failed listing just leaves the list empty, the
  // composer keeps working). Fresh uploads are prepended in place; the
  // next remount re-fetches.
  const canClone = Boolean(model.voiceCloning)
  const [clonedVoices, setClonedVoices] = useState([])
  const [uploadOpen, setUploadOpen] = useState(false)
  useEffect(() => {
    if (!canClone) return
    let cancelled = false
    listVoices()
      .then((list) => {
        if (!cancelled) setClonedVoices(list)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [canClone])

  // Backend truth: is this model generating right now? Polled here (2 s)
  // instead of in App, so the busy/queue indicator doesn't re-render the
  // whole tree (docs/decisions.md "Frontend state architecture" #2).
  const status = useModelStatus(model.id)
  const busy = Boolean(status?.busy)

  // "Edit prompt" bumps the composer focus token; when it changes, focus the
  // textarea with the caret at the end (replaces the old
  // getElementById("speak-text") + setTimeout(0) hack). The prev-token guard
  // keeps the effect from stealing focus on mount — the textarea already
  // has autoFocus.
  const prevFocusToken = useRef(focusToken)
  useEffect(() => {
    if (prevFocusToken.current === focusToken) return
    prevFocusToken.current = focusToken
    const el = textareaRef.current
    if (!el) return
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
  }, [focusToken])
  // Our request is in flight, but another generation owns the queue.
  const queued = speaking && status != null && !busy && status.queue > 1
  const ahead = queued ? status.queue - 1 : 0

  // Speak failed with a readiness 503: re-check availability with fresh
  // data and show the matching feedback (docs/decisions.md "Readiness
  // checks" #2–#3, "Toast notifications"): a dialog for a missing model
  // or a missing binary. Falls back to the backend's descriptive message.
  async function handleUnavailable(err) {
    // Reuse the context refresh (fresh health + models); null means the
    // re-check itself failed — fall through to the raw backend message.
    const fresh = await refreshBackend()
    if (fresh) {
      const { health: h, models: m } = fresh
      if (h?.llamaTts && h.llamaTts.exists === false) {
        showMissingBinaryDialog(h.llamaTts.path)
        return
      }
      const freshModel = m.find((x) => x.id === model.id) ?? model
      if (freshModel && freshModel.available === false) {
        showMissingModelDialog(freshModel)
        return
      }
    }
    notify("error", err.message, {
      title: "Generation failed",
      timeout: 0,
      priority: "high",
    })
  }

  async function handleSpeak(event) {
    event.preventDefault()
    if (!text.trim() || speaking) return
    // The chat thread keeps the sent text (pending placeholder, then the
    // record), so clear the composer right away — the request uses the
    // captured value, not the (now-empty) textarea.
    const spoken = text.trim()
    setText("")
    setSpeaking(true)
    // Tell the chat context a generation is in flight (pending placeholder
    // turn) — pass the captured text so it survives composer edits
    // mid-generation.
    setPending({ text: spoken })
    setError(null)
    try {
      await speakModel(model.id, { text: spoken, voice })
      // Generation done: re-fetch the chat list so the record pops in, and
      // play the completion chime.
      refreshChat()
      new Audio("/sfx/completion.wav").play().catch(() => {})
    } catch (err) {
      // Nothing reached the chat history — put the text back so it isn't
      // lost on a failed generation.
      setText(spoken)
      if (err.status === 503) {
        // Readiness failure (missing binary/model files): show the
        // matching feedback — dialog for a missing model, persistent toast
        // for a missing binary — no inline alert for missing pieces
        // (docs/decisions.md "Toast notifications" #1).
        handleUnavailable(err)
      } else {
        setError({ message: err.message, status: err.status })
      }
    } finally {
      setSpeaking(false)
      clearPending()
    }
  }

  return (
    <>
      <form onSubmit={handleSpeak} className="flex flex-col gap-4">
        <Field>
          <InputGroup className="ring-2 ring-ring/30">
            <InputGroupTextarea
              ref={textareaRef}
              autoFocus
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl+Enter submits (generates); Shift+Enter does nothing
                // (swallowed, no newline); plain Enter stays a newline so
                // multi-line text works.
                if (event.key !== "Enter") return
                if (event.ctrlKey || event.metaKey) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                } else if (event.shiftKey) {
                  event.preventDefault()
                }
              }}
              placeholder="Type something to speak…"
              className="max-h-32 min-h-auto"
            />
            <InputGroupAddon align="block-end">
              <InputGroupText className="tabular-nums">
                {text.length}
              </InputGroupText>
              <NativeSelect
                id="model-select"
                size="sm"
                className="ml-auto"
                value={model.id}
                onChange={(event) => setSelectedId(event.target.value)}
                aria-label="Model"
              >
                {models.map((m) => (
                  <NativeSelectOption key={m.id} value={m.id}>
                    {m.displayName ?? m.id}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {/* Voice select: declared built-in voices, plus — for
                voice-cloning models — cloned voices and the upload entry.
                Models without either speak with their single built-in
                voice (llama-tts ignores --tts-voice) — nothing to pick,
                so hide the select. */}
              {((model.voices?.length ?? 0) > 0 || canClone) && (
                <NativeSelect
                  id="voice-select"
                  size="sm"
                  value={voice}
                  onChange={(event) => {
                    const value = event.target.value
                    // "Manage voices…" isn't a voice — open the dialog and
                    // keep the current selection (controlled select snaps back).
                    if (value === MANAGE_VOICES) {
                      setUploadOpen(true)
                      return
                    }
                    setVoice(value)
                  }}
                  aria-label="Voice"
                >
                  {/* Cloning models without a default voice (chatterbox)
                    speak with the engine default when none is given —
                    keep it selectable. */}
                  {canClone && !model.defaultVoice && (
                    <NativeSelectOption value="">Default</NativeSelectOption>
                  )}
                  {(model.voices ?? []).map((v) => (
                    <NativeSelectOption key={v} value={v}>
                      {v}
                    </NativeSelectOption>
                  ))}
                  {clonedVoices.length > 0 && (
                    <NativeSelectOptGroup label="Cloned">
                      {clonedVoices.map((v) => (
                        <NativeSelectOption key={v.id} value={v.id}>
                          {v.name}
                        </NativeSelectOption>
                      ))}
                    </NativeSelectOptGroup>
                  )}
                  {canClone && (
                    <NativeSelectOption value={MANAGE_VOICES}>
                      Manage voices…
                    </NativeSelectOption>
                  )}
                </NativeSelect>
              )}
              <InputGroupButton
                type="submit"
                variant="default"
                size="default"
                disabled={speaking || !text.trim()}
              >
                {speaking ? (queued ? "Queued…" : "Synthesizing…") : "Send"}
                <SendHorizonal data-icon="inline-start" />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
          {queued && (
            <FieldDescription>
              {ahead} {ahead === 1 ? "generation" : "generations"} ahead in the
              queue
            </FieldDescription>
          )}
        </Field>

        {error && (
          <Alert variant="destructive">
            <AlertTitle>Speech failed</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )}
      </form>
      <ManageVoicesDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        voices={clonedVoices}
        onUploaded={(record) => {
          // Newest first — the fresh record goes on top; selecting it right
          // away matches "upload it, then speak with it".
          setClonedVoices((prev) => [record, ...prev])
          setVoice(record.id)
        }}
        onDeleted={(record) => {
          setClonedVoices((prev) => prev.filter((v) => v.id !== record.id))
          // If the deleted voice was selected, fall back to the model
          // default (or "" — the engine default for chatterbox).
          if (voice === record.id) {
            setVoice(model.defaultVoice ?? model.voices?.[0] ?? "")
          }
        }}
        onRenamed={(record) => {
          // Replace the record in place — the id (and the selection)
          // don't change, only the display name.
          setClonedVoices((prev) =>
            prev.map((v) => (v.id === record.id ? record : v))
          )
        }}
      />
    </>
  )
}
