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
import {
  AudioPlayer,
  AudioPlayerPlay,
  AudioPlayerSeek,
  AudioPlayerTime,
  AudioPlayerVolume,
} from "@/components/ui/audio-player"
import { VoicePicker } from "@/components/voice-picker"
import { speakModel } from "@/lib/api"
import { Pause, Play, Volume2 } from "lucide-react"
import { useState } from "react"

export function SpeakCard({ model, onGenerated }) {
  const [text, setText] = useState("")
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState(null) // { message, status }
  const [record, setRecord] = useState(null)

  async function handleSpeak(event) {
    event.preventDefault()
    if (!text.trim() || speaking) return
    setSpeaking(true)
    setError(null)
    try {
      const result = await speakModel(model.id, { text: text.trim(), voice })
      setRecord(result)
      onGenerated?.()
    } catch (err) {
      setError({ message: err.message, status: err.status })
    } finally {
      setSpeaking(false)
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
              <FieldLabel htmlFor="speak-text">Text</FieldLabel>
              <Textarea
                id="speak-text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder="Type something to speak…"
                rows={3}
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

          <div>
            <Button type="submit" disabled={speaking || !text.trim()}>
              <Volume2 data-icon="inline-start" />
              {speaking ? "Synthesizing…" : "Speak"}
            </Button>
          </div>

          {record && (
            <AudioPlayer src={record.url} className="w-full">
              <AudioPlayerPlay>
                {({ playing }) =>
                  playing ? <Pause data-icon="inline-start" /> : <Play data-icon="inline-start" />
                }
              </AudioPlayerPlay>
              <AudioPlayerSeek />
              <AudioPlayerTime />
              <AudioPlayerVolume />
            </AudioPlayer>
          )}
        </form>
      </CardContent>
    </Card>
  )
}