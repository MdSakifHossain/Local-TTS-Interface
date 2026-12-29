// @ts-nocheck
// One turn of the chat thread: the user's text row (align="end") followed
// by the reply row (align="start") holding a compact audio player. Both
// rows carry a sender avatar and a three-dot menu (user: "Copy message" /
// "Edit prompt"; reply: "Show command" / "Download audio"). Rendered once
// per backend record by ChatThread — the shared player logic (one clip at a
// time) lives there; this component receives the shared player and whether
// this record is the active one, and opens the "Show command" dialog
// imperatively via showContent().

import {
  AudioPlayer,
  AudioPlayerPlay,
  AudioPlayerRate,
  AudioPlayerSeek,
  AudioPlayerTime,
} from "@/components/ui/audio-player"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
} from "@/components/ui/message"
import { MessageScrollerItem } from "@/components/ui/message-scroller"
import { useComposer } from "@/hooks/use-composer"
import { showContent } from "@/lib/dialog-manager"
import { formatTime } from "@/lib/format"
import { notify } from "@/lib/notify"
import { prettyVoice } from "@/lib/voices"
import {
  CopyIcon,
  DownloadIcon,
  MoreVerticalIcon,
  Pause,
  PencilIcon,
  Play,
  TerminalIcon,
} from "lucide-react"

// Rows that aren't the active record render this frozen controller, so
// their playhead, time and play icon stay still instead of tracking the
// shared player (the shared controller is intentional — one clip at a
// time — but only the playing row should reflect it).
const IDLE_PLAYER = {
  buffered: 0,
  currentTime: 0,
  duration: 0,
  element: null,
  error: null,
  loop: false,
  muted: false,
  pause: () => {},
  playbackRate: 1,
  playing: false,
  seek: () => {},
  setLoop: () => {},
  setMuted: () => {},
  setPlaybackRate: () => {},
  setVolume: () => {},
  status: "idle",
  time: { subscribe: () => () => {} },
  toggle: async () => {},
  volume: 1,
}

// Downloads a record's audio. WAV: plain link — the file is always there.
// MP3: converted on demand by the backend; fetched first so a failure
// never lands as a corrupt .mp3, and the backend's error message goes to
// an error toast (settled feedback mechanism, docs/decisions.md "Toast
// notifications"). The menu item is never disabled — the toast IS the UX.
async function downloadAudio(record, format = "wav") {
  const filename = record.filename || `${record.id}.wav`
  if (format === "wav") {
    const link = document.createElement("a")
    link.href = record.url
    link.download = filename
    link.click()
    return
  }

  try {
    const res = await fetch(`${record.url}?format=mp3`)
    if (!res.ok) {
      const body = await res.json().catch(() => null)
      throw new Error((body && body.error) || `MP3 download failed (${res.status})`)
    }
    const blob = await res.blob()
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = filename.replace(/\.wav$/, ".mp3")
    link.click()
    URL.revokeObjectURL(link.href)
  } catch (err) {
    notify("error", err.message, { title: "MP3 download failed" })
  }
}

/**
 * One record's turn: user row (skipped for audio-only records without
 * text) + reply row with the shared-player pill.
 *
 * @param record      the backend audio record
 * @param player      the shared `useAudioPlayer` controller from ChatThread
 * @param active      whether this record is the one loaded in the shared player
 * @param onTogglePlay loads this record (or toggles it if already active)
 */
export function MessageRow({ record, player, active, onTogglePlay }) {
  // "Edit prompt" writes the record's text back into the composer draft and
  // bumps the focus token so InputBox focuses the textarea.
  const { setText, requestFocus } = useComposer()

  const time = formatTime(record.createdAt)
  const meta = [
    // Capitalize each dash-separated segment: model name plus
    // the model/mmproj quant suffixes (f32, q8_0, ...) are all
    // lowercase in the id. Voice is already pretty.
    record.modelId &&
      record.modelId
        .split("-")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join("-"),
    record.voice ? prettyVoice(record.voice) : null,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <MessageScrollerItem messageId={record.id} scrollAnchor>
      <MessageGroup>
        {/* Records without text (older entries) are audio-only:
          no user row, just the reply. */}
        {record.text && (
          <Message align="end">
            <MessageAvatar>
              <Avatar>
                <AvatarImage src="/user.svg" alt="You" />
                <AvatarFallback>You</AvatarFallback>
              </Avatar>
            </MessageAvatar>
            <MessageContent>
              <Bubble align="end">
                {/* whitespace-pre-line: keep the user's newlines
                  (HTML collapses \n to a space by default). */}
                <BubbleContent className="whitespace-pre-line">
                  {record.text}
                </BubbleContent>
                {/* Three-dot menu floats just left of the
                  bubble, revealed on hover/focus — same
                  pattern as the reply-side menu. */}
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon-lg"
                        aria-label="Message options"
                        className="absolute top-1/2 right-full mr-2 -translate-y-1/2 opacity-0 transition-opacity group-hover/bubble:opacity-100 focus-visible:opacity-100"
                      />
                    }
                  >
                    <MoreVerticalIcon className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start">
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        onClick={() =>
                          navigator.clipboard
                            .writeText(record.text)
                            .then(() =>
                              notify("success", "Prompt has been copied!", {
                                title: "Copied",
                              })
                            )
                        }
                      >
                        <CopyIcon />
                        Copy message
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          setText(record.text)
                          requestFocus()
                        }}
                      >
                        <PencilIcon />
                        Edit prompt
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </Bubble>
              <MessageFooter>{time}</MessageFooter>
            </MessageContent>
          </Message>
        )}
        <Message align="start">
          <MessageAvatar>
            <Avatar>
              <AvatarImage src="/vite.svg" alt="Model" />
              <AvatarFallback>AI</AvatarFallback>
            </Avatar>
          </MessageAvatar>
          <MessageContent>
            {/* Compact pill player (styled on the AudioPlayer
              below). The wrapper only provides the hover group
              + positioning context for the floating
              three-dot menu. */}
            <div className="group relative flex w-fit items-center">
              <AudioPlayer
                player={active ? player : IDLE_PLAYER}
                // Pill with an opaque card background, border,
                // and shadow so it reads as sitting on top of
                // the page background instead of blending in.
                className="w-72 rounded-full border bg-card px-2 py-1.5 shadow-sm"
                // Shared controller: keyboard shortcuts on one
                // row would fight the others.
                shortcuts={false}
              >
                <AudioPlayerPlay
                  className="size-8"
                  // Not this record's turn: the shared player
                  // has no src, so the built-in toggle would be
                  // a no-op (and the button disabled). Load and
                  // play this record through the parent instead.
                  // Props must be spread conditionally:
                  // mergeProps lets explicit `undefined` values
                  // override the internal ones.
                  {...(active
                    ? {}
                    : {
                        disabled: false,
                        onClick: () => onTogglePlay(record),
                      })}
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
                <AudioPlayerTime type="current" />
                <AudioPlayerRate />
              </AudioPlayer>
              {/* Three-dot menu floats just past the player's
                right edge, revealed on hover over the player or
                keyboard focus. */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon-lg"
                      aria-label="Reply options"
                      className="absolute top-1/2 left-full ml-2 -translate-y-1/2 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                    />
                  }
                >
                  <MoreVerticalIcon className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuGroup>
                    {record.command && (
                      <DropdownMenuItem
                        onClick={() =>
                          showContent({ title: "Command", command: record.command })
                        }
                      >
                        <TerminalIcon />
                        Show command
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem onClick={() => downloadAudio(record)}>
                      <DownloadIcon />
                      Download (.wav)
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => downloadAudio(record, "mp3")}
                    >
                      <DownloadIcon />
                      Download (.mp3)
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <MessageFooter>{meta}</MessageFooter>
          </MessageContent>
        </Message>
      </MessageGroup>
    </MessageScrollerItem>
  )
}