// @ts-nocheck
import { StatusDot } from "@/components/status-dot"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Play, Square, Users } from "lucide-react"
import { useEffect, useRef } from "react"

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

  // Chime when the model finishes loading (-> running) or is stopped (-> stopped).
  const prevState = useRef(state)
  useEffect(() => {
    if (state === "running" && prevState.current !== "running") {
      new Audio("/sfx/activation.wav").play().catch(() => {})
    }
    if (state === "stopped" && prevState.current !== "stopped") {
      new Audio("/sfx/game-over.mp3").play().catch(() => {})
    }
    prevState.current = state
  }, [state])

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg font-medium">
          <span className="flex min-w-0 items-center gap-3">
            <StatusDot status={state === "running" ? "running" : "stopped"} />
            <span className="truncate">{model.displayName ?? model.id}</span>
          </span>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-1.5">
          <Users className="size-4" />
          {model.voices?.length ?? 0} Voices
        </CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-2">
        <Badge variant={stateBadgeVariant(state)}>{state ?? "unknown"}</Badge>
        <div className="flex items-center gap-2">
          {(state === "stopped" || state === "failed" || !state) && (
            <Button
              size="default"
              disabled={isBusy}
              onClick={() => onAction(model.id, "start")}
            >
              <Play />{" "}
              {isBusy && busy.action === "start" ? "Starting…" : "Start"}
            </Button>
          )}
          {state === "running" && (
            <Button
              size="default"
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
