// @ts-nocheck
import { CommandBlock } from "@/components/command-block"
import { ConfirmDialog } from "@/components/confirm-dialog"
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
  useAudioPlayerContext,
} from "@/components/ui/audio-player"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import {
  VolumeControlMute,
  VolumeControlSlider,
} from "@/components/ui/volume-control"
import { deleteAudio } from "@/lib/api"
import { prettyVoice, voiceGender, voiceLocale } from "@/lib/voices"
import {
  Download,
  Music,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Terminal,
  Trash2,
  Volume1,
  VolumeX,
} from "lucide-react"
import { useState } from "react"

// Spinner shown while a new utterance is being synthesized.
function AudioPlayerLoading() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Spinner />
        </EmptyMedia>
        <EmptyTitle>Generating speech</EmptyTitle>
        <EmptyDescription>
          Please wait, this only takes a moment.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

// Mute toggle icon (lucide) instead of the default "Mute"/"Unmute" text.
function VolumeToggleIcon() {
  const { muted } = useAudioPlayerContext()
  return muted ? <VolumeX className="size-5" /> : <Volume1 className="size-5" />
}

// Right-hand panel showing the latest generated audio (audiocn AudioPlayer,
// styled like the docs "card" example).
export function AudioPanel({ record, model, loading, command, onDeleted }) {
  const [deleting, setDeleting] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [error, setError] = useState(null)

  async function handleDelete() {
    if (!record) return
    setDeleting(true)
    setError(null)
    try {
      await deleteAudio(record.id)
      setConfirmOpen(false)
      onDeleted?.(record.id)
    } catch (err) {
      setError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <aside className="flex h-full w-full items-center justify-center">
      {loading && <AudioPlayerLoading />}
      {!loading && !record && (
        <Empty>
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
      {!loading && record && (
        <Card size="sm" className="w-full max-w-xl">
          <CardContent>
            <AudioPlayer
              className="w-full flex-col items-stretch"
              src={record?.url}
            >
              <div className="flex items-center gap-3">
                <span className="flex size-12 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Music className="size-5" />
                </span>
                <div className="flex min-w-0 flex-col">
                  <AudioPlayerTitle>
                    {record.title || "Speech"}
                  </AudioPlayerTitle>
                  <AudioPlayerDescription>
                    {[
                      record.voice &&
                        `${voiceLocale(record.voice)} · ${voiceGender(record.voice) === "male" ? "Male" : "Female"} · ${prettyVoice(record.voice)}`,
                      model?.displayName ?? model?.id,
                    ]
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
                <AudioPlayerVolume>
                  <VolumeControlMute>
                    <VolumeToggleIcon />
                  </VolumeControlMute>
                  <VolumeControlSlider />
                </AudioPlayerVolume>
              </div>

              {error && (
                <p className="text-sm text-destructive">
                  Delete failed: {error}
                </p>
              )}

              <div className="mt-6 flex justify-between gap-2">
                <div className="grid w-full grid-cols-2 gap-2">
                  {command && (
                    <Popover>
                      <PopoverTrigger
                        render={<Button variant="outline" size="lg" />}
                      >
                        <Terminal data-icon="inline-start" />
                        Command
                      </PopoverTrigger>
                      <PopoverContent
                        side="top"
                        align="end"
                        className="w-[36rem] max-w-[calc(100vw-2rem)]"
                      >
                        <CommandBlock command={command} />
                      </PopoverContent>
                    </Popover>
                  )}
                  <Button
                    variant="outline"
                    size="lg"
                    render={<a href={record.url} download={record.filename} />}
                  >
                    <Download data-icon="inline-start" />
                    Download
                  </Button>
                </div>
                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    size="icon-lg"
                    disabled={deleting}
                    onClick={() => setConfirmOpen(true)}
                  >
                    <Trash2 data-icon="inline-start" />
                    {/* {deleting ? "Deleting…" : "Delete"} */}
                  </Button>
                </div>
              </div>
            </AudioPlayer>
          </CardContent>
        </Card>
      )}
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        onConfirm={handleDelete}
        confirming={deleting}
        title="Delete this audio?"
        description={`"${record?.title || record?.filename || "Speech"}" will be permanently removed.`}
      />
    </aside>
  )
}
