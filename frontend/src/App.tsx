// @ts-nocheck
import { ChatThread } from "@/components/chat-thread"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { SpeakCard } from "@/components/speak-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { clearAudio, getHealth, getModelStatus, listModels } from "@/lib/api"
import { notify } from "@/lib/notify"
import { Trash2Icon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Badge } from "./components/ui/badge"

// How often the selected model's busy/queue status is refreshed.
const STATUS_POLL_MS = 2000

// Where the user can build the llama-tts binary. Readiness feedback is a
// persistent error toast — same content requirements as the old native
// alert()s (docs/decisions.md "Readiness checks" #2–#3), new delivery
// mechanism (docs/decisions.md "Toast notifications").
const LLAMA_CPP_BUILD_URL =
  "https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"

// Persistent (timeout: 0), high-priority error toasts: they replace the
// blocking alert()s, so they must not auto-dismiss. Descriptions are
// inline-only JSX — Base UI renders them inside a <p> (see lib/notify.ts).
function notifyMissingBinary() {
  notify(
    "error",
    <>
      Build llama.cpp so the binary exists at the configured path:{" "}
      <a
        href={LLAMA_CPP_BUILD_URL}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        build docs
      </a>
    </>,
    { title: "llama-tts binary not found", timeout: 0, priority: "high" }
  )
}

function notifyMissingModel(model) {
  const name = model.displayName ?? model.id
  notify(
    "error",
    <>
      Not found at the configured path:
      {(model.missing ?? []).map((m) => (
        <span
          key={`${m.kind}:${m.path}`}
          className="block min-w-0 font-mono text-xs break-all"
        >
          {m.kind} file: {m.path}
        </span>
      ))}
      {model.downloadCommand && (
        <span className="block">
          Download it with:{" "}
          <code className="font-mono text-xs break-all">
            {model.downloadCommand}
          </code>
        </span>
      )}
      <span className="block">
        If the files live elsewhere, check the model paths in
        backend/config/models.json.
      </span>
    </>,
    { title: `Model "${name}" is not available`, timeout: 0, priority: "high" }
  )
}

export function App() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  // { busy, queue } for the selected model (null = unknown/unreachable).
  const [status, setStatus] = useState(null)
  const [backendError, setBackendError] = useState(null)
  // Bumped whenever the audio list changed (new record, clear chat) so
  // ChatThread re-fetches. The thread owns the records themselves.
  const [audioKey, setAudioKey] = useState(0)
  const [generating, setGenerating] = useState(false)
  // The text that was submitted when generation started — what the pending
  // placeholder turn shows while the record is in flight.
  const [pendingText, setPendingText] = useState(null)
  // "Clear chat" confirmation flow: dialog open + async action in flight.
  const [clearOpen, setClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  // Record count reported by ChatThread — the trash button (and its
  // Ctrl+Shift+D shortcut) only show/work when there is something to delete.
  const [recordCount, setRecordCount] = useState(0)
  // One shared draft, so switching models keeps what was typed.
  const [text, setText] = useState("")
  // Selected voice (controlled by App); reset to the model default whenever
  // the selection changes.
  const [voice, setVoice] = useState("")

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
  }, [refresh])

  // The picker drives the speak panel; the first model is selected by default.
  const selected = models.find((m) => m.id === selectedId) ?? models[0] ?? null

  // Model-missing toast fires when a model is selected (availability comes
  // from /api/models, re-checked server-side on every request).
  const selectedModelIdForAvailability = selected?.id
  useEffect(() => {
    if (selected && selected.available === false) notifyMissingModel(selected)
    // Once per selection change; `selected` is read fresh from the render.
  }, [selectedModelIdForAvailability])

  // Voice follows the model default on selection (mirrors the old
  // SpeakCard-internal state, which reset per model via its `key`).
  const selectedModelIdForVoice = selected?.id
  useEffect(() => {
    if (!selected) return
    setVoice(selected.defaultVoice ?? selected.voices?.[0] ?? "")
  }, [selectedModelIdForVoice])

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

  // Ctrl+Shift+D opens the "Clear chat" confirmation — same as clicking the
  // trash button in the header (the dialog still requires confirming).
  // Gated on recordCount like the button itself: nothing to delete → no-op.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        if (recordCount > 0) setClearOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [recordCount])

  // Speak failed with a readiness 503: re-check availability with fresh
  // data and show the matching persistent error toast (docs/decisions.md
  // "Readiness checks" #2–#3, "Toast notifications"). Falls back to the
  // backend's descriptive message.
  const handleUnavailable = useCallback(
    async (err) => {
      try {
        const [h, m] = await Promise.all([getHealth(), listModels()])
        setHealth(h)
        setModels(m)
        if (h?.llamaTts && h.llamaTts.exists === false) {
          notifyMissingBinary()
          return
        }
        const model = m.find((x) => x.id === selected?.id) ?? selected
        if (model && model.available === false) {
          notifyMissingModel(model)
          return
        }
      } catch {
        // Fresh check failed — fall through to the raw backend message.
      }
      notify("error", err.message, {
        title: "Generation failed",
        timeout: 0,
        priority: "high",
      })
    },
    [selected]
  )

  // "Edit prompt" from a thread message: put that text back into the
  // composer and focus the textarea with the caret at the end. The timeout
  // lets React commit the new value before focusing.
  function handleEditPrompt(value) {
    setText(value)
    setTimeout(() => {
      const el = document.getElementById("speak-text")
      if (!el) return
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }, 0)
  }

  // Destructive: DELETE /api/audio wipes every record. On success, close
  // the dialog, bump audioKey so the thread re-fetches (empty), and confirm
  // with a success toast.
  async function handleClear() {
    setClearing(true)
    try {
      await clearAudio()
      setClearOpen(false)
      setAudioKey((k) => k + 1)
      notify("success", "All messages and generated audio deleted.")
    } catch (err) {
      notify("error", err.message, { title: "Clear chat failed" })
    } finally {
      setClearing(false)
    }
  }

  return (
    <div className="mx-auto flex h-svh max-w-7xl flex-col gap-6 overflow-hidden px-4 pt-4 pb-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/vite.svg" alt="" className="size-12" />
          <h1 className="text-3xl font-bold tracking-tight">Local TTS</h1>
        </div>
        <div className="flex items-center gap-2">
          {recordCount > 0 && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Clear chat"
              onClick={() => setClearOpen(true)}
            >
              <Trash2Icon />
            </Button>
          )}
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

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <ChatThread
          refreshKey={audioKey}
          pending={
            generating && pendingText != null ? { text: pendingText } : null
          }
          onEditPrompt={handleEditPrompt}
          onCountChange={setRecordCount}
        />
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
          onGenerated={() => {
            setAudioKey((k) => k + 1)
            new Audio("/sfx/completion.wav").play().catch(() => {})
          }}
          onSpeakingChange={(speaking) => {
            setGenerating(speaking)
            // Capture the submitted text so the placeholder turn keeps
            // showing it even if the composer is edited mid-generation.
            setPendingText(speaking ? text.trim() : null)
          }}
          onUnavailable={handleUnavailable}
        />
      )}

      <ConfirmDialog
        open={clearOpen}
        onOpenChange={setClearOpen}
        onConfirm={handleClear}
        confirming={clearing}
        title="Clear chat?"
        description="All messages and generated audio will be deleted. This cannot be undone."
        confirmLabel="Clear chat"
      />
    </div>
  )
}

export default App
