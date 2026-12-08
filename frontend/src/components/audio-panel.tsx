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
import { Music, Pause, Play, SkipBack, SkipForward } from "lucide-react"

// Right-hand panel showing the latest generated audio (audiocn AudioPlayer,
// styled like the docs "card" example).
export function AudioPanel({ record, model }) {
  return (
    <aside className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold">Output</h2>
      <AudioPlayer
        className="w-full flex-col items-stretch rounded-xl border p-4"
        src={record?.url}
      >
        <div className="flex items-center gap-3">
          <span className="bg-muted text-muted-foreground flex size-12 items-center justify-center rounded-lg">
            <Music className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col">
            <AudioPlayerTitle>
              {record ? "Speech" : "No audio yet"}
            </AudioPlayerTitle>
            <AudioPlayerDescription>
              {record
                ? [record.voice, model?.displayName ?? model?.id]
                    .filter(Boolean)
                    .join(" · ")
                : "Generate speech to hear it here."}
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
      </AudioPlayer>
    </aside>
  )
}