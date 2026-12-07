// @ts-nocheck
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import {
  clearAudio,
  deleteAudio,
  getHealth,
  listAudio,
  listModels,
  speakModel,
  startModel,
  stopModel,
} from "@/lib/api"
import {
  ChevronDown,
  Download,
  Mars,
  Pause,
  Play,
  RotateCcwClock,
  Square,
  Trash2,
  Venus,
  Volume2,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function voiceGender(voice) {
  // Kokoro voice ids encode language+gender: a/b = American/British, f/m = gender.
  return voice[1] === "m" ? "male" : "female"
}

function voiceLocale(voice) {
  // Kokoro voice id 1st char: a = American, b = British.
  return voice[0] === "b" ? "British" : "American"
}

function prettyVoice(voice) {
  const name = voice.split("_")[1] ?? voice
  return name.charAt(0).toUpperCase() + name.slice(1)
}

function formatTime(iso) {
  try {
    const diff = Date.now() - new Date(iso).getTime()
    const mins = Math.floor(diff / 60000)
    if (mins < 1) return "just now"
    if (mins < 60) return `${mins}m ago`
    const hrs = Math.floor(mins / 60)
    if (hrs < 24) return `${hrs}h ago`
    const days = Math.floor(hrs / 24)
    return `${days}d ago`
  } catch {
    return iso
  }
}

function stateBadgeVariant(state) {
  switch (state) {
    case "running":
      return "default"
    case "failed":
    case "error":
      return "destructive"
    case "starting":
    case "stopping":
      return "outline"
    default:
      return "secondary"
  }
}

function LibrarySheet({ items, onItemsChange }) {
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState(null)
  // One expanded item at a time; all collapsed by default.
  const [expandedId, setExpandedId] = useState(null)
  const [playingId, setPlayingId] = useState(null)
  const [clearing, setClearing] = useState(false)
  const audioRefs = useRef({})
  // Standalone player for trigger-button playback. Collapsible content is
  // unmounted when collapsed, so its <audio> element can't be used.
  const triggerAudioRef = useRef(null)

  function togglePlay(record) {
    const current = triggerAudioRef.current
    if (current && current.dataset.recordId === record.id) {
      if (!current.paused) {
        current.pause()
        return
      }
      // Paused or ended: resume (play() restarts ended clips from 0).
      current.play().catch(() => {})
      return
    }
    current?.pause()
    // Avoid double playback with the content <audio> element, if mounted.
    audioRefs.current[record.id]?.pause()
    const audio = new Audio(record.url)
    audio.dataset.recordId = record.id
    audio.onplay = () => setPlayingId(record.id)
    audio.onpause = () => setPlayingId((id) => (id === record.id ? null : id))
    audio.onended = () => setPlayingId((id) => (id === record.id ? null : id))
    audio.onerror = () => setPlayingId((id) => (id === record.id ? null : id))
    triggerAudioRef.current = audio
    audio.play().catch(() => {})
  }

  // Stop playback if the current record disappears (e.g. deleted).
  useEffect(() => {
    const ids = new Set(items.map((i) => i.id))
    if (playingId && !ids.has(playingId)) {
      audioRefs.current[playingId]?.pause()
      triggerAudioRef.current?.pause()
      triggerAudioRef.current = null
      setPlayingId(null)
    }
  }, [items, playingId])

  async function handleDelete(id) {
    setBusyId(id)
    setError(null)
    try {
      await deleteAudio(id)
      await onItemsChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="outline" size="lg">
            <RotateCcwClock data-icon="inline-start" /> Library ({items.length})
          </Button>
        }
      />
      <SheetContent side="right" className="max-w-xl! gap-0">
        <SheetHeader>
          <SheetTitle>Audio library</SheetTitle>
          <SheetDescription>
            Newest first · persisted by the backend
          </SheetDescription>
        </SheetHeader>
        <div className="flex items-center justify-end px-6 pb-6">
          <Button
            size="sm"
            variant="destructive"
            disabled={clearing || items.length === 0}
            onClick={async () => {
              setClearing(true)
              try {
                await clearAudio()
                triggerAudioRef.current?.pause()
                triggerAudioRef.current = null
                setPlayingId(null)
                await onItemsChange()
              } catch (err) {
                setError(err.message)
              } finally {
                setClearing(false)
              }
            }}
          >
            <Trash2 data-icon="inline-start" />
            Clear all
          </Button>
        </div>
        <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-6">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Delete failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No audio yet</EmptyTitle>
                <EmptyDescription>
                  Synthesize something with the speak form and it will show up
                  here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            items.map((record) => {
              const expanded = expandedId === record.id
              return (
                <Collapsible
                  key={record.id}
                  className="rounded-2xl data-open:bg-muted"
                  open={expanded}
                  onOpenChange={(next) =>
                    setExpandedId(next ? record.id : null)
                  }
                >
                  <CollapsibleTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="lg"
                        className="w-full py-4"
                      />
                    }
                  >
                    <Badge variant="outline">
                      {formatTime(record.createdAt)}
                    </Badge>
                    <span className="ml-auto flex items-center gap-1.5 py-4">
                      {record.url && (
                        <>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              const a = document.createElement("a")
                              a.href = record.url
                              a.download = record.filename
                              a.click()
                            }}
                          >
                            <Download data-icon="inline-start" />
                          </Button>
                          <Button
                            size="icon-sm"
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              togglePlay(record)
                            }}
                          >
                            {playingId === record.id ? (
                              <Pause data-icon="inline-start" size={16} />
                            ) : (
                              <Play data-icon="inline-start" size={16} />
                            )}
                          </Button>
                        </>
                      )}
                      <ChevronDown className="transition-transform group-data-panel-open/button:rotate-180" />
                    </span>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="flex w-full flex-col items-start gap-4 p-2.5 text-sm">
                    <div className="flex w-full items-center gap-2">
                      <audio
                        ref={(el) => {
                          if (el) audioRefs.current[record.id] = el
                          else delete audioRefs.current[record.id]
                        }}
                        controls
                        src={record.url}
                        className="w-full"
                      />
                      <Button
                        size="icon-sm"
                        variant="destructive"
                        disabled={busyId === record.id}
                        onClick={() => handleDelete(record.id)}
                      >
                        <Trash2 data-icon="inline-start" />
                      </Button>
                    </div>

                    <div className="flex w-full items-center justify-end gap-2">
                      {record.voice && (
                        <>
                          <Badge variant="outline">
                            {voiceLocale(record.voice)}
                          </Badge>
                          <Badge variant="outline">
                            {voiceGender(record.voice) === "male"
                              ? "Male"
                              : "Female"}
                          </Badge>
                          <Badge variant="secondary">
                            {prettyVoice(record.voice)}
                          </Badge>
                        </>
                      )}
                      <Badge variant="outline">
                        {formatBytes(record.bytes)}
                      </Badge>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              )
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function SpeakCard({ model, onGenerated }) {
  const [text, setText] = useState("")
  const [voice, setVoice] = useState(
    model.defaultVoice ?? model.voices?.[0] ?? ""
  )
  const [gender, setGender] = useState(
    voiceGender(model.defaultVoice ?? model.voices?.[0] ?? "af_heart")
  )
  const [speaking, setSpeaking] = useState(false)

  const voicesByGender = {
    female: (model.voices ?? []).filter((v) => voiceGender(v) === "female"),
    male: (model.voices ?? []).filter((v) => voiceGender(v) === "male"),
  }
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
            <Field>
              <FieldLabel>Voice</FieldLabel>
              <Tabs value={gender} onValueChange={setGender}>
                <TabsList>
                  <TabsTrigger value="female">
                    <Venus /> Female ({voicesByGender.female.length})
                  </TabsTrigger>
                  <TabsTrigger value="male">
                    <Mars /> Male ({voicesByGender.male.length})
                  </TabsTrigger>
                </TabsList>
                {["female", "male"].map((g) => (
                  <TabsContent
                    key={g}
                    value={g}
                    className="flex flex-col gap-3"
                  >
                    {["American", "British"].map((locale) => {
                      const group = voicesByGender[g].filter(
                        (v) => voiceLocale(v) === locale
                      )
                      if (group.length === 0) return null
                      return (
                        <div key={locale} className="flex flex-col gap-2">
                          <span className="text-xs font-medium text-muted-foreground">
                            {locale} ({group.length})
                          </span>
                          <RadioGroup
                            value={voice}
                            onValueChange={setVoice}
                            className="grid grid-cols-4 gap-2"
                          >
                            {group.map((v) => (
                              <label
                                key={v}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-accent has-[[data-checked]]:border-primary has-[[data-checked]]:bg-accent"
                              >
                                <RadioGroupItem value={v} />
                                {prettyVoice(v)}
                              </label>
                            ))}
                          </RadioGroup>
                        </div>
                      )
                    })}
                  </TabsContent>
                ))}
              </Tabs>
            </Field>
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
            <audio controls src={record.url} className="w-full">
              <track kind="captions" />
            </audio>
          )}
        </form>
      </CardContent>
    </Card>
  )
}

export function App() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [backendError, setBackendError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busy, setBusy] = useState(null) // { id, action } while a start/stop is in flight
  const [audioItems, setAudioItems] = useState([])

  const refreshAudio = useCallback(async () => {
    try {
      setAudioItems(await listAudio())
    } catch {
      // Listing failure is non-fatal; the library keeps its last items.
    }
  }, [])

  const refresh = useCallback(async () => {
    try {
      const [h, m] = await Promise.all([getHealth(), listModels()])
      setHealth(h)
      setModels(m)
      setBackendError(null)
    } catch (err) {
      setBackendError(err.message)
    }
  }, [])

  useEffect(() => {
    refresh()
    refreshAudio()
  }, [refresh, refreshAudio])

  // Poll while any model is in a transitional state (start/stop in flight
  // elsewhere, or a slow llama-server boot).
  const transitional = models.some((m) =>
    ["starting", "stopping"].includes(m.process?.state)
  )
  useEffect(() => {
    if (!transitional) return undefined
    const timer = setInterval(refresh, 2000)
    return () => clearInterval(timer)
  }, [transitional, refresh])

  async function runAction(id, action) {
    setBusy({ id, action })
    setActionError(null)
    try {
      await (action === "start" ? startModel(id) : stopModel(id))
      await refresh()
    } catch (err) {
      setActionError(
        `${action === "start" ? "Start" : "Stop"} failed: ${err.message}`
      )
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="floating size-12" />
          <h1 className="text-3xl font-bold tracking-tight">Local TTS</h1>
        </div>
        <div className="flex items-center gap-2">
          <LibrarySheet items={audioItems} onItemsChange={refreshAudio} />
          {health ? (
            <Badge variant="secondary">
              API v{health.version} · up {Math.round(health.uptimeSeconds)}s
            </Badge>
          ) : (
            <Badge variant="outline">
              {backendError ? "offline" : "connecting…"}
            </Badge>
          )}
        </div>
      </header>

      {backendError && (
        <Alert variant="destructive">
          <AlertTitle>Backend unreachable</AlertTitle>
          <AlertDescription>
            {backendError} — start it with `bun run start` in backend/.
          </AlertDescription>
        </Alert>
      )}

      {actionError && (
        <Alert variant="destructive">
          <AlertTitle>Action failed</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {models.map((model) => {
        const state = model.process?.state
        const isBusy = busy?.id === model.id
        return (
          <Card key={model.id} size="sm">
            <CardHeader>
              <CardTitle>{model.displayName ?? model.id}</CardTitle>
              <CardDescription>
                {model.voices?.length ?? 0} voices
                {model.defaultVoice ? ` · default ${model.defaultVoice}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-2">
              <Badge variant={stateBadgeVariant(state)}>
                {state ?? "unknown"}
              </Badge>
              <div className="flex items-center gap-2">
                {(state === "stopped" || state === "failed" || !state) && (
                  <Button
                    size="sm"
                    disabled={isBusy}
                    onClick={() => runAction(model.id, "start")}
                  >
                    <Play />{" "}
                    {isBusy && busy.action === "start" ? "Starting…" : "Start"}
                  </Button>
                )}
                {state === "running" && (
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={isBusy}
                    onClick={() => runAction(model.id, "stop")}
                  >
                    <Square />{" "}
                    {isBusy && busy.action === "stop" ? "Stopping…" : "Stop"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}

      {models
        .filter((model) => model.process?.state === "running")
        .map((model) => (
          <SpeakCard
            key={`speak-${model.id}`}
            model={model}
            onGenerated={refreshAudio}
          />
        ))}
    </div>
  )
}

export default App
