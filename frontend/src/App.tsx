// @ts-nocheck
import { AudioPanel } from "@/components/audio-panel"
import { LibrarySheet } from "@/components/library-sheet"
import { ModelCard } from "@/components/model-card"
import { SpeakCard } from "@/components/speak-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import {
  getHealth,
  listAudio,
  listModels,
  startModel,
  stopModel,
} from "@/lib/api"
import { useCallback, useEffect, useState } from "react"

export function App() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [backendError, setBackendError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busy, setBusy] = useState(null) // { id, action } while a start/stop is in flight
  const [audioItems, setAudioItems] = useState([])
  const [latestRecord, setLatestRecord] = useState(null)
  const [generating, setGenerating] = useState(false)

  const refreshAudio = useCallback(async () => {
    try {
      const items = await listAudio()
      setAudioItems(items)
      // If the record shown in the audio player card was deleted (e.g. from
      // the library sheet), clear the card so it doesn't point at a 404.
      setLatestRecord((r) =>
        r && !items.some((i) => i.id === r.id) ? null : r
      )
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
      // Stopping clears the audio player card so a later start doesn't
      // resurface the last generated audio.
      if (action === "stop") {
        // Stop sound plays in ModelCard on the -> stopped state transition.
        setLatestRecord(null)
      }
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
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-6 p-6">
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

      {models.map((model) => (
        <ModelCard
          key={model.id}
          model={model}
          busy={busy}
          onAction={runAction}
        />
      ))}

      {models.some((model) => model.process?.state === "running") && (
        <div className="grid flex-1 items-start gap-6 md:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-6">
            {models
              .filter((model) => model.process?.state === "running")
              .map((model) => (
                <SpeakCard
                  key={`speak-${model.id}`}
                  model={model}
                  onGenerated={(record) => {
                    refreshAudio()
                    setLatestRecord(record)
                    new Audio("/sfx/completion.wav").play().catch(() => {})
                  }}
                  onSpeakingChange={setGenerating}
                />
              ))}
          </div>

          <AudioPanel
            record={latestRecord}
            loading={generating}
            onDeleted={(id) => {
              refreshAudio()
              setLatestRecord((r) => (r?.id === id ? null : r))
            }}
          />
        </div>
      )}
    </div>
  )
}

export default App
