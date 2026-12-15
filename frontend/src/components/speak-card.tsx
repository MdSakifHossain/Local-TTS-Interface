// @ts-nocheck
import { StatusDot } from "@/components/status-dot"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupTextarea,
} from "@/components/ui/input-group"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { speakModel } from "@/lib/api"
import { AudioLines } from "lucide-react"
import { useState } from "react"

// `status` is the selected model's `/status` payload ({ busy, queue }) —
// the backend's view of the one-shot generation queue.
export function SpeakCard({
  models,
  model,
  onModelChange,
  status,
  text,
  onTextChange,
  voice,
  onVoiceChange,
  onGenerated,
  onSpeakingChange,
}) {
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null) // { message, status }

  // Backend truth: is this model generating right now?
  const busy = Boolean(status?.busy)
  // Our request is in flight, but another generation owns the queue.
  const queued = speaking && status != null && !busy && status.queue > 1
  const ahead = queued ? status.queue - 1 : 0

  async function handleSpeak(event) {
    event.preventDefault()
    if (!text.trim() || speaking) return
    setSpeaking(true)
    onSpeakingChange?.(true)
    setError(null)
    try {
      const result = await speakModel(model.id, { text: text.trim(), voice })
      onGenerated?.(result)
    } catch (err) {
      setError({ message: err.message, status: err.status })
    } finally {
      setSpeaking(false)
      onSpeakingChange?.(false)
    }
  }

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Speak
          <StatusDot status={busy ? "generating" : "idle"} />
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSpeak} className="flex flex-col gap-4">
          <Field>
            <FieldLabel htmlFor="speak-text">Text</FieldLabel>
            <InputGroup>
              <InputGroupTextarea
                id="speak-text"
                value={text}
                onChange={(event) => onTextChange(event.target.value)}
                placeholder="Type something to speak…"
                className="min-h-32"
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
                    onChange={(event) => onVoiceChange(event.target.value)}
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
                  size="sm"
                  disabled={speaking || !text.trim()}
                >
                  <AudioLines data-icon="inline-start" />
                  {speaking
                    ? queued
                      ? "Queued…"
                      : "Synthesizing…"
                    : "Generate"}
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            {queued && (
              <FieldDescription>
                {ahead} {ahead === 1 ? "generation" : "generations"} ahead in
                the queue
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
      </CardContent>
    </Card>
  )
}
