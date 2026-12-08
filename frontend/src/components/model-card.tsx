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
import { Play, Square, Users } from "lucide-react"
import { prettyVoice, voiceGender, voiceLocale } from "@/lib/voices"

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
  const defaultVoice = model.defaultVoice ?? model.voices?.[0]

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>{model.displayName ?? model.id}</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-1.5">
          <Users className="size-4" />
          {model.voices?.length ?? 0} Voices · Default:
          {defaultVoice && (
            <>
              <Badge variant="secondary">{voiceLocale(defaultVoice)}</Badge>
              <Badge variant="secondary">
                {voiceGender(defaultVoice) === "male" ? "Male" : "Female"}
              </Badge>
              <Badge variant="outline">{prettyVoice(defaultVoice)}</Badge>
            </>
          )}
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