// @ts-nocheck
import { ChatThread } from "@/components/chat-thread"
import { ErrorBoundary } from "@/components/error-boundary"
import { Header } from "@/components/header"
import { SpeakComposer } from "@/components/speak-composer"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useBackend } from "@/hooks/use-backend"
import { showMissingModelDialog } from "@/lib/readiness"
import { useEffect } from "react"

export function App() {
  // Backend state (health, models, selection, refresh) lives in
  // BackendProvider — see hooks/use-backend.tsx. App only reads selected +
  // backendError (availability dialog, SpeakComposer gating, unreachable alert);
  // the model picker, the 503 readiness handling, and the clear-chat flow
  // live in SpeakComposer / ClearChat; the header (badge, ClearChat) lives in
  // components/header.tsx.
  const { selected, backendError } = useBackend()

  // Model-missing dialog fires when a model is selected (availability comes
  // from /api/models, re-checked server-side on every request).
  const selectedModelIdForAvailability = selected?.id
  useEffect(() => {
    if (selected && selected.available === false) showMissingModelDialog(selected)
    // Once per selection change; `selected` is read fresh from the render.
  }, [selected, selectedModelIdForAvailability])

  return (
    <div className="mx-auto flex h-svh max-w-7xl flex-col gap-6 overflow-hidden px-4 pt-4 pb-3">
      <Header />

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

      {selected && <SpeakComposer key={selected.id} />}
    </div>
  )
}

export default App
