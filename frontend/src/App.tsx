// @ts-nocheck
import { useCallback, useEffect, useState } from "react"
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
import { getHealth, listModels, startModel, stopModel } from "@/lib/api"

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

export function App() {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [backendError, setBackendError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [busy, setBusy] = useState(null) // { id, action } while a start/stop is in flight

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
      setActionError(`${action === "start" ? "Start" : "Stop"} failed: ${err.message}`)
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-medium">Local TTS</h1>
        {health ? (
          <Badge variant="secondary">
            API v{health.version} · up {Math.round(health.uptimeSeconds)}s
          </Badge>
        ) : (
          <Badge variant="outline">{backendError ? "offline" : "connecting…"}</Badge>
        )}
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
              <Badge variant={stateBadgeVariant(state)}>{state ?? "unknown"}</Badge>
              <div className="flex items-center gap-2">
                {(state === "stopped" || state === "failed" || !state) && (
                  <Button size="sm" disabled={isBusy} onClick={() => runAction(model.id, "start")}>
                    {isBusy && busy.action === "start" ? "Starting…" : "Start"}
                  </Button>
                )}
                {state === "running" && (
                  <Button size="sm" variant="outline" disabled={isBusy} onClick={() => runAction(model.id, "stop")}>
                    {isBusy && busy.action === "stop" ? "Stopping…" : "Stop"}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}

      <p className="text-sm text-muted-foreground">
        Speak UI and the audio library are coming in the next milestone.
      </p>
    </div>
  )
}

export default App