// @ts-nocheck
import {
  AudioPlayer,
  AudioPlayerPlay,
  AudioPlayerRate,
  AudioPlayerSeek,
  AudioPlayerTime,
} from "@/components/ui/audio-player"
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
  Mars,
  Pause,
  Play,
  Trash2,
  Venus,
} from "lucide-react"

export function AudioRecordRow({
  index,
  record,
  expanded,
  onToggleExpand,
  onTogglePlay,
  isPlaying,
  onDelete,
  busy,
  player,
  isActive,
}) {
  return (
    <Collapsible
      className="rounded-2xl data-open:bg-muted"
      open={expanded}
      onOpenChange={onToggleExpand}
    >
      <div className="flex w-full items-center gap-2">
        <p className="mr-4 font-semibold">{index + 1}.</p>
        <Button
          size="icon-sm"
          variant="outline"
          onClick={() => onTogglePlay(record)}
        >
          {isPlaying ? (
            <Pause data-icon="inline-start" size={16} />
          ) : (
            <Play data-icon="inline-start" size={16} />
          )}
        </Button>
        <Button
          size="icon-sm"
          variant="outline"
          onClick={() => {
            const a = document.createElement("a")
            a.href = record.url
            a.download = record.filename
            a.click()
          }}
        >
          <Download data-icon="inline-start" />
        </Button>
        <CollapsibleTrigger
          render={
            <Button
              variant="ghost"
              size="lg"
              className="flex-1 justify-start gap-4 py-4"
            />
          }
        >
          <Badge variant="default">{formatTime(record.createdAt)}</Badge>

          {record.voice &&
            (voiceGender(record.voice) === "male" ? (
              <Mars className="size-5 text-blue-500" aria-label="Male" />
            ) : (
              <Venus className="size-5 text-pink-500" aria-label="Female" />
            ))}
          <ChevronDown className="ml-auto transition-transform group-data-panel-open/button:rotate-180" />
        </CollapsibleTrigger>
        {record.url && (
          <div className="flex items-center gap-1.5">
            <Button
              size="icon-sm"
              variant="destructive"
              disabled={busy}
              onClick={() => onDelete(record.id)}
            >
              <Trash2 data-icon="inline-start" />
            </Button>
          </div>
        )}
      </div>
      <CollapsibleContent className="flex w-full flex-col items-start gap-4 p-2.5 text-sm">
        <div className="flex w-full flex-col items-center gap-1">
          <AudioPlayer
            player={player}
            className="w-full max-w-md rounded-full border py-1 pr-3 pl-1"
          >
            <AudioPlayerPlay
              className="size-8"
              // Not this record's turn: the shared player has no src, so the
              // built-in toggle would be a no-op (and the button disabled).
              // Load and play this record through the parent instead. Props
              // must be spread conditionally: mergeProps lets explicit
              // `undefined` values override the internal ones.
              {...(isActive
                ? {}
                : { disabled: false, onClick: () => onTogglePlay(record) })}
            >
              {({ playing }) =>
                playing ? (
                  <Pause data-icon="inline-start" size={16} />
                ) : (
                  <Play data-icon="inline-start" size={16} />
                )
              }
            </AudioPlayerPlay>
            <AudioPlayerSeek />
            <AudioPlayerTime type="remaining" />
            <AudioPlayerRate />
          </AudioPlayer>
          {record.title && (
            <span className="mt-1.5 w-full max-w-md truncate text-left text-xs text-muted-foreground/70 italic">
              {record.title}
            </span>
          )}
        </div>

        <div className="flex w-full items-center justify-end gap-2">
          {record.voice && (
            <>
              <Badge variant="outline">{voiceLocale(record.voice)}</Badge>
              <Badge variant="outline">
                {voiceGender(record.voice) === "male" ? "Male" : "Female"}
              </Badge>
              <Badge variant="outline">{prettyVoice(record.voice)}</Badge>
            </>
          )}
          <Badge variant="outline">{formatBytes(record.bytes)}</Badge>
        </div>
      </CollapsibleContent>
    </Collapsible>
  )
}
