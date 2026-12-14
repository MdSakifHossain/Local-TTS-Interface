// @ts-nocheck
import { StatusDot } from "@/components/status-dot"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Textarea } from "@/components/ui/textarea"
import { VoicePicker } from "@/components/voice-picker"
import { speakModel } from "@/lib/api"
import { AudioLines } from "lucide-react"
import { useState } from "react"

// `status` is the selected model's `/status` payload ({ busy, queue }) —
// the backend's view of the one-shot generation queue.
export function SpeakCard({ model, status, onGenerated, onSpeakingChange }) {
  const [text, setText] = useState("")
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )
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
        <CardDescription>
          Synthesize speech with {model.displayName ?? model.id}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSpeak} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="speak-text">Text</FieldLabel>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {text.length}
                </span>
              </div>
              <Textarea
                id="speak-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Type something to speak…"
                className="min-h-32"
              />
            </Field>
            <VoicePicker model={model} voice={voice} onVoiceChange={setVoice} />
          </FieldGroup>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>Speech failed</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={speaking || !text.trim()}
          >
            <AudioLines data-icon="inline-start" />
            {speaking ? (queued ? "Queued…" : "Synthesizing…") : "Generate"}
          </Button>
          {queued && (
            <p className="text-center text-xs text-muted-foreground">
              {ahead} {ahead === 1 ? "generation" : "generations"} ahead in the
              queue
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  )
}
