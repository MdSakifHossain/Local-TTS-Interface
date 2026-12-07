// @ts-nocheck
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { formatBytes, formatTime } from "@/lib/format"
import { prettyVoice, voiceGender, voiceLocale } from "@/lib/voices"
import {
  ChevronDown,
  Download,
  Pause,
  Play,
  Trash2,
} from "lucide-react"

export function AudioRecordRow({
  record,
  expanded,
  onToggleExpand,
  onTogglePlay,
  isPlaying,
  onDelete,
  busy,
  onAudioEl,
}) {
  return (
    <Collapsible
      className="rounded-2xl data-open:bg-muted"
      open={expanded}
      onOpenChange={onToggleExpand}
    >
      <CollapsibleTrigger
        render={
          <Button variant="ghost" size="lg" className="w-full py-4" />
        }
      >
        <Badge variant="outline">{formatTime(record.createdAt)}</Badge>
        <span className="ml-auto flex items-center gap-1.5 py-4">
          {record.url && (
            <>
              <Button
                size="icon-sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation()
                  const a = document.createElement("a")
                  a.href = record.url
                  a.download = record.filename
                  a.click()
                }}
              >
                <Download data-icon="inline-start" />
              </Button>
              <Button
                size="icon-sm"
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation()
                  onTogglePlay(record)
                }}
              >
                {isPlaying ? (
                  <Pause data-icon="inline-start" size={16} />
                ) : (
                  <Play data-icon="inline-start" size={16} />
                )}
              </Button>
            </>
          )}
          <ChevronDown className="transition-transform group-data-panel-open/button:rotate-180" />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex w-full flex-col items-start gap-4 p-2.5 text-sm">
        <div className="flex w-full items-center gap-2">
          <audio
            ref={onAudioEl}
            controls
            src={record.url}
            className="w-full"
          />
          <Button
            size="icon-sm"
            variant="destructive"
            disabled={busy}
            onClick={() => onDelete(record.id)}
          >
            <Trash2 data-icon="inline-start" />
          </Button>
        </div>

        <div className="flex w-full items-center justify-end gap-2">
          {record.voice && (
            <>
              <Badge variant="outline">{voiceLocale(record.voice)}</Badge>
              <Badge variant="outline">
                {voiceGender(record.voice) === "male" ? "Male" : "Female"}
              </Badge>
              <Badge variant="secondary">{prettyVoice(record.voice)}</Badge>
            </>
          )}
          <Badge variant="outline">{formatBytes(record.bytes)}</Badge>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}