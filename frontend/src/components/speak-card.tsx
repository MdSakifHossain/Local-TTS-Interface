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
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { useChat } from "@/hooks/use-chat"
import { useComposer } from "@/hooks/use-composer"
import { useModelStatus } from "@/hooks/use-model-status"
import { speakModel } from "@/lib/api"
import { SendHorizonal } from "lucide-react"
import { useEffect, useRef, useState } from "react"

export function SpeakCard({
  models,
  model,
  onModelChange,
  onGenerated,
  onUnavailable,
}) {
  const { setPending, clearPending } = useChat()
  // The draft text lives in ComposerProvider (one shared draft, so switching
  // models keeps what was typed); `focusToken` is how "Edit prompt" asks us
  // to take focus (docs/decisions.md "Frontend state architecture" step 8).
  const { text, setText, focusToken } = useComposer()
  const textareaRef = useRef(null)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null) // { message, status }
  // Voice is owned here and initialized from the model default; App's
  // `key={selected.id}` remounts us on model change, so no reset effect.
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )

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
      const result = await speakModel(model.id, { text: spoken, voice })
      onGenerated?.(result)
    } catch (err) {
      // Nothing reached the chat history — put the text back so it isn't
      // lost on a failed generation.
      setText(spoken)
      if (err.status === 503) {
        // Readiness failure (missing binary/model files): App shows the
        // persistent readiness toast — no inline alert for missing pieces
        // (docs/decisions.md "Toast notifications").
        onUnavailable?.(err)
      } else {
        setError({ message: err.message, status: err.status })
      }
    } finally {
      setSpeaking(false)
      clearPending()
    }
  }

  return (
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
              onChange={(event) => onModelChange(event.target.value)}
              aria-label="Model"
            >
              {models.map((m) => (
                <NativeSelectOption key={m.id} value={m.id}>
                  {m.displayName ?? m.id}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            {/* Models without a declared voice speak with their single
                built-in voice (llama-tts ignores --tts-voice) — nothing
                to pick, so hide the select. */}
            {(model.voices?.length ?? 0) > 0 && (
              <NativeSelect
                id="voice-select"
                size="sm"
                value={voice}
                onChange={(event) => setVoice(event.target.value)}
                aria-label="Voice"
              >
                {model.voices.map((v) => (
                  <NativeSelectOption key={v} value={v}>
                    {v}
                  </NativeSelectOption>
                ))}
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
  )
}
