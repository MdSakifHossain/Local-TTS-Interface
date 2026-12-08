// @ts-nocheck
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

export function SpeakCard({ model, onGenerated, onSpeakingChange }) {
  const [text, setText] = useState("")
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null) // { message, status }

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
        <CardTitle>Speak</CardTitle>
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
              <AlertTitle>
                {error.status === 409 ? "Model not running" : "Speech failed"}
              </AlertTitle>
              <AlertDescription>
                {error.status === 409
                  ? `${error.message} — start the model first.`
                  : error.message}
              </AlertDescription>
            </Alert>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={speaking || !text.trim()}
          >
            <AudioLines data-icon="inline-start" />
            {speaking ? "Synthesizing…" : "Generate"}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
