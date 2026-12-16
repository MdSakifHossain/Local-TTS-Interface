// @ts-nocheck
import { AudioPanel } from "@/components/audio-panel"
import { buildPreviewCommand } from "@/components/command-block"
import { LibrarySheet } from "@/components/library-sheet"
import { SpeakCard } from "@/components/speak-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { getHealth, getModelStatus, listAudio, listModels } from "@/lib/api"
import { useCallback, useEffect, useState } from "react"
import { Badge } from "./components/ui/badge"

// How often the selected model's busy/queue status is refreshed.
const STATUS_POLL_MS = 2000

// Where the user can build the llama-tts binary. Readiness feedback is the
// browser's native alert() and nothing fancier (docs/decisions.md
// "Readiness checks" #1–#3).
const LLAMA_CPP_BUILD_URL =
  "https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"

function alertMissingBinary() {
  window.alert(
    `llama-tts binary not found.\n\nBuild llama.cpp so the binary exists at the configured path:\n${LLAMA_CPP_BUILD_URL}`
  )
}

function alertMissingModel(model) {
  const name = model.displayName ?? model.id
  const paths = (model.missing ?? [])
    .map((m) => `  ${m.kind} file: ${m.path}`)
    .join("\n")
  let message = `Model "${name}" is not available — not found at the configured path:\n${paths}\n\n`
  if (model.downloadCommand) {
    message += `Download it with:\n  ${model.downloadCommand}\n\n`
  }
  message += "If the files live elsewhere, check the model paths in backend/config/models.json."
  window.alert(message)
}

export function App() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  // { busy, queue } for the selected model (null = unknown/unreachable).
  const [status, setStatus] = useState(null)
  const [backendError, setBackendError] = useState(null)
  const [audioItems, setAudioItems] = useState([])
  const [latestRecord, setLatestRecord] = useState(null)
  const [generating, setGenerating] = useState(false)
  // One shared draft, so switching models keeps what was typed.
  const [text, setText] = useState("")
  // Selected voice (controlled by App so the command preview can use it);
  // reset to the model default whenever the selection changes.
  const [voice, setVoice] = useState("")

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

  // The picker drives the speak panel; the first model is selected by default.
  const selected = models.find((m) => m.id === selectedId) ?? models[0] ?? null

  // Model-missing alert fires when a model is selected (availability comes
  // from /api/models, re-checked server-side on every request).
  const selectedModelIdForAvailability = selected?.id
  useEffect(() => {
    if (selected && selected.available === false) alertMissingModel(selected)
    // Once per selection change; `selected` is read fresh from the render.
  }, [selectedModelIdForAvailability])

  // Voice follows the model default on selection (mirrors the old
  // SpeakCard-internal state, which reset per model via its `key`).
  const selectedModelIdForVoice = selected?.id
  useEffect(() => {
    if (!selected) return
    setVoice(selected.defaultVoice ?? selected.voices?.[0] ?? "")
  }, [selectedModelIdForVoice])

  // Live preview of the llama-tts command for the current selection —
  // same argv the backend would spawn, updated on every keystroke.
  const previewCommand = selected
    ? buildPreviewCommand({
        llamaTtsPath: health?.llamaTtsPath,
        model: selected,
        text: text.trim(),
        voice,
        lang: selected.lang ?? undefined,
      })
    : null

  // Busy/queue indicator: poll the selected model's status. There is no
  // process state to watch anymore — generations are one-shot and queued
  // globally (docs/decisions.md #2, #3).
  const selectedModelId = selected?.id
  useEffect(() => {
    if (!selectedModelId) return undefined
    let cancelled = false
    async function poll() {
      try {
        const next = await getModelStatus(selectedModelId)
        if (!cancelled) setStatus(next)
      } catch {
        // Best-effort indicator; the health alert covers an unreachable backend.
      }
    }
    poll()
    const timer = setInterval(poll, STATUS_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [selectedModelId])

  // Speak failed with a readiness 503: re-check availability with fresh
  // data and show the matching native alert (docs/decisions.md "Readiness
  // checks" #1–#3). Falls back to the backend's descriptive message.
  const handleUnavailable = useCallback(
    async (err) => {
      try {
        const [h, m] = await Promise.all([getHealth(), listModels()])
        setHealth(h)
        setModels(m)
        if (h?.llamaTts && h.llamaTts.exists === false) {
          alertMissingBinary()
          return
        }
        const model = m.find((x) => x.id === selected?.id) ?? selected
        if (model && model.available === false) {
          alertMissingModel(model)
          return
        }
      } catch {
        // Fresh check failed — fall through to the raw backend message.
      }
      window.alert(err.message)
    },
    [selected]
  )

  return (
    <div className="mx-auto flex h-svh max-w-7xl flex-col gap-6 overflow-hidden px-1 pt-4 pb-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/vite.svg" alt="" className="size-12" />
          <h1 className="text-3xl font-bold tracking-tight">Local TTS</h1>
        </div>
        <div className="flex items-center gap-2">
          <LibrarySheet items={audioItems} onItemsChange={refreshAudio} />
          {health ? (
            <Badge variant="secondary">API v{health.version}</Badge>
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

      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        {selected && (
          <AudioPanel
            record={latestRecord}
            loading={generating}
            command={previewCommand}
            onDeleted={(id) => {
              refreshAudio()
              setLatestRecord((r) => (r?.id === id ? null : r))
            }}
          />
        )}
      </main>

      {selected && (
        <SpeakCard
          key={selected.id}
          models={models}
          model={selected}
          onModelChange={setSelectedId}
          text={text}
          onTextChange={setText}
          voice={voice}
          onVoiceChange={setVoice}
          // Ignore a status payload that belongs to a previously selected model.
          status={status?.model === selected.id ? status : null}
          onGenerated={(record) => {
            refreshAudio()
            setLatestRecord(record)
            new Audio("/sfx/completion.wav").play().catch(() => {})
          }}
          onSpeakingChange={setGenerating}
          onUnavailable={handleUnavailable}
        />
      )}
    </div>
  )
}

export default App
