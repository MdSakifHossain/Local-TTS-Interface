// @ts-nocheck
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Play, Square } from "lucide-react"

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
      return "outline"
  }
}

export function ModelCard({ model, busy, onAction }) {
  const state = model.process?.state
  const isBusy = busy?.id === model.id

  return (
    <Card size="sm">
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
            <Button
              size="sm"
              disabled={isBusy}
              onClick={() => onAction(model.id, "start")}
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
              onClick={() => onAction(model.id, "stop")}
            >
              <Square />{" "}
              {isBusy && busy.action === "stop" ? "Stopping…" : "Stop"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}