// @ts-nocheck
import { ChatThread } from "@/components/chat-thread"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { SpeakCard } from "@/components/speak-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useBackend } from "@/hooks/use-backend"
import { useChat } from "@/hooks/use-chat"
import { clearAudio } from "@/lib/api"
import { notifyMissingBinary, notifyMissingModel } from "@/lib/readiness"
import { notify } from "@/lib/notify"
import { Trash2Icon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Badge } from "./components/ui/badge"

export function App() {
  // Backend state (health, models, selection, refresh) lives in
  // BackendProvider — see hooks/use-backend.tsx.
  const {
    health,
    models,
    selectedId,
    setSelectedId,
    backendError,
    refresh,
    selected,
  } = useBackend()
  // Audio records + their fetches live in ChatProvider — see
  // hooks/use-chat.tsx. App only reads the derived count (trash-button
  // gating) and calls refresh() after a generation or a clear chat.
  const { count, refresh: refreshChat } = useChat()
  // The text submitted when generation started — what the pending
  // placeholder turn shows while the record is in flight (null = idle).
  const [pending, setPending] = useState(null)
  // "Clear chat" confirmation flow: dialog open + async action in flight.
  const [clearOpen, setClearOpen] = useState(false)
  const [clearing, setClearing] = useState(false)
  // One shared draft, so switching models keeps what was typed.
  const [text, setText] = useState("")

  // Model-missing toast fires when a model is selected (availability comes
  // from /api/models, re-checked server-side on every request).
  const selectedModelIdForAvailability = selected?.id
  useEffect(() => {
    if (selected && selected.available === false) notifyMissingModel(selected)
    // Once per selection change; `selected` is read fresh from the render.
  }, [selectedModelIdForAvailability])

  // Ctrl+Shift+D opens the "Clear chat" confirmation — same as clicking the
  // trash button in the header (the dialog still requires confirming).
  // Gated on the record count like the button itself: nothing to delete →
  // no-op.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        if (count > 0) setClearOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [count])

  // Speak failed with a readiness 503: re-check availability with fresh
  // data and show the matching persistent error toast (docs/decisions.md
  // "Readiness checks" #2–#3, "Toast notifications"). Falls back to the
  // backend's descriptive message.
  const handleUnavailable = useCallback(
    async (err) => {
      // Reuse the context refresh (fresh health + models); null means the
      // re-check itself failed — fall through to the raw backend message.
      const fresh = await refresh()
      if (fresh) {
        const { health: h, models: m } = fresh
        if (h?.llamaTts && h.llamaTts.exists === false) {
          notifyMissingBinary()
          return
        }
        const model = m.find((x) => x.id === selected?.id) ?? selected
        if (model && model.available === false) {
          notifyMissingModel(model)
          return
        }
      }
      notify("error", err.message, {
        title: "Generation failed",
        timeout: 0,
        priority: "high",
      })
    },
    [refresh, selected]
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
  // the dialog, refresh the chat context (empty list), and confirm with a
  // success toast.
  async function handleClear() {
    setClearing(true)
    try {
      await clearAudio()
      setClearOpen(false)
      refreshChat()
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
          {count > 0 && (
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
        <ChatThread pending={pending} onEditPrompt={handleEditPrompt} />
      </main>

      {selected && (
        <SpeakCard
          key={selected.id}
          models={models}
          model={selected}
          onModelChange={setSelectedId}
          text={text}
          onTextChange={setText}
          onGenerated={() => {
            refreshChat()
            new Audio("/sfx/completion.wav").play().catch(() => {})
          }}
          onSubmit={(spoken) => setPending({ text: spoken })}
          onDone={() => setPending(null)}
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
