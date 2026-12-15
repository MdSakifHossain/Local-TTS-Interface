// @ts-nocheck
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { Users } from "lucide-react"

// One entry in the model picker. There is no process state and no start/stop
// anymore — selecting a model is all a card does; generation lives in
// SpeakCard (docs/decisions.md #3).
export function ModelCard({ model, selected, onSelect }) {
  // Models without a declared voice list have a single built-in voice
  // (llama-tts ignores --tts-voice for them) — show 1, not 0.
  const voiceCount = model.voices?.length || 1
  return (
    <Card
      size="sm"
      role="button"
      aria-pressed={selected}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        "cursor-pointer transition-colors hover:bg-accent/40",
        selected && "ring-2 ring-primary"
      )}
    >
      <CardHeader>
        <CardTitle className="truncate text-lg font-medium">
          {model.displayName ?? model.id}
        </CardTitle>
        <CardDescription className="flex items-center gap-1.5">
          <Users className="size-4" />
          {voiceCount} {voiceCount === 1 ? "Voice" : "Voices"}
        </CardDescription>
      </CardHeader>
    </Card>
  )
}