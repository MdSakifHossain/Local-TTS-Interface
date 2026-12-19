// @ts-nocheck
import { ChatThread } from "@/components/chat-thread"
import { ClearChat } from "@/components/clear-chat"
import { ErrorBoundary } from "@/components/error-boundary"
import { SpeakCard } from "@/components/speak-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "./components/ui/badge"
import { useBackend } from "@/hooks/use-backend"
import { notifyMissingModel } from "@/lib/readiness"
import { useEffect } from "react"

export function App() {
  // Backend state (health, models, selection, refresh) lives in
  // BackendProvider — see hooks/use-backend.tsx. App only reads health +
  // selected (header badge, availability toast, SpeakCard gating); the
  // model picker, the 503 readiness handling, and the clear-chat flow live
  // in SpeakCard / ClearChat.
  const { health, selected, backendError } = useBackend()

  // Model-missing toast fires when a model is selected (availability comes
  // from /api/models, re-checked server-side on every request).
  const selectedModelIdForAvailability = selected?.id
  useEffect(() => {
    if (selected && selected.available === false) notifyMissingModel(selected)
    // Once per selection change; `selected` is read fresh from the render.
  }, [selectedModelIdForAvailability])

  return (
    <div className="mx-auto flex h-svh max-w-7xl flex-col gap-6 overflow-hidden px-4 pt-4 pb-3">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src="/vite.svg" alt="" className="size-12" />
          <h1 className="text-3xl font-bold tracking-tight">Local TTS</h1>
        </div>
        <div className="flex items-center gap-2">
          <ClearChat />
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
        {/* A render error inside the thread degrades to the boundary's
          fallback here; the header + composer keep working. */}
        <ErrorBoundary>
          <ChatThread />
        </ErrorBoundary>
      </main>

      {selected && <SpeakCard key={selected.id} />}
    </div>
  )
}

export default App
