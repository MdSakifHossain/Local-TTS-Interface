import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useEffect, useState } from "react"

type Health = { status: string; version: string; uptimeSeconds: number }

type ModelInfo = {
  id: string
  displayName?: string
  defaultVoice?: string
  voices?: string[]
  process?: { state?: string }
}

function stateBadgeVariant(state?: string) {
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
  const [health, setHealth] = useState<Health | null>(null)
  const [models, setModels] = useState<ModelInfo[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch("/api/health").then((r) => r.json()),
      fetch("/api/models").then((r) => r.json()),
    ])
      .then(([h, m]) => {
        setHealth(h as Health)
        setModels((m as { models?: ModelInfo[] }).models ?? (m as ModelInfo[]))
      })
      .catch(() =>
        setError(
          "Backend unreachable — start it with `bun run start` in backend/."
        )
      )
  }, [])

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-medium">Local TTS</h1>
        {health ? (
          <Badge variant="secondary">
            API v{health.version} · up {Math.round(health.uptimeSeconds)}s
          </Badge>
        ) : (
          <Badge variant="outline">{error ? "offline" : "connecting…"}</Badge>
        )}
      </header>

      {error && (
        <Card>
          <CardContent className="text-muted-foreground">{error}</CardContent>
        </Card>
      )}

      {models.map((model) => (
        <Card key={model.id} size="sm">
          <CardHeader>
            <CardTitle>{model.displayName ?? model.id}</CardTitle>
            <CardDescription>
              {model.voices?.length ?? 0} voices
              {model.defaultVoice ? ` · default ${model.defaultVoice}` : ""}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center gap-2">
            <Badge variant={stateBadgeVariant(model.process?.state)}>
              {model.process?.state ?? "unknown"}
            </Badge>
          </CardContent>
        </Card>
      ))}

      <p className="text-sm text-muted-foreground">
        Speak UI and the audio library are coming in the next milestone.
      </p>
    </div>
  )
}

export default App
