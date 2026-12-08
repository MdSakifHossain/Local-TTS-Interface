// @ts-nocheck
import {
  AudioPlayer,
  AudioPlayerControls,
  AudioPlayerDescription,
  AudioPlayerPlay,
  AudioPlayerSeek,
  AudioPlayerSkipBack,
  AudioPlayerSkipForward,
  AudioPlayerTime,
  AudioPlayerTitle,
  AudioPlayerVolume,
} from "@/components/ui/audio-player"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Skeleton } from "@/components/ui/skeleton"
import { Music, Pause, Play, SkipBack, SkipForward } from "lucide-react"

// Skeleton placeholder shaped like the audio player card, shown while a new
// utterance is being synthesized.
function AudioPlayerSkeleton() {
  return (
    <div className="flex w-full flex-col items-stretch gap-4 rounded-xl border p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-12 rounded-lg" />
        <div className="flex min-w-0 flex-col gap-1.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-2 w-full rounded-full" />
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-24 rounded-full" />
        <Skeleton className="h-4 w-20" />
      </div>
    </div>
  )
}

// Right-hand panel showing the latest generated audio (audiocn AudioPlayer,
// styled like the docs "card" example).
export function AudioPanel({ record, model, loading }) {
  return (
    <aside className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold">Output</h2>
      {loading && <AudioPlayerSkeleton />}
      {!loading && !record && (
        <Empty className="border py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Music />
            </EmptyMedia>
            <EmptyTitle>No audio yet</EmptyTitle>
            <EmptyDescription>
              Generate speech to hear it here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
      {!loading && record && <AudioPlayer
        className="w-full flex-col items-stretch rounded-xl border p-4"
        src={record?.url}
      >
        <div className="flex items-center gap-3">
          <span className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-lg">
            <Music className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <AudioPlayerTitle>{record.title || "Speech"}</AudioPlayerTitle>
            <AudioPlayerDescription>
              {[record.voice, model?.displayName ?? model?.id]
                .filter(Boolean)
                .join(" · ")}
            </AudioPlayerDescription>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <AudioPlayerTime />
          <AudioPlayerSeek />
          <AudioPlayerTime type="remaining" />
        </div>
        <div className="flex items-center justify-between">
          <AudioPlayerControls>
            <AudioPlayerSkipBack>
              <SkipBack />
            </AudioPlayerSkipBack>
            <AudioPlayerPlay>
              {({ playing }) => (playing ? <Pause /> : <Play />)}
            </AudioPlayerPlay>
            <AudioPlayerSkipForward>
              <SkipForward />
            </AudioPlayerSkipForward>
          </AudioPlayerControls>
          <AudioPlayerVolume />
        </div>
      </AudioPlayer>}
    </aside>
  )
}