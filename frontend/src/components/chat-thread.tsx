// @ts-nocheck
// Chat thread: one turn per backend audio record — the user's text row
// (align="end") followed by a reply row (align="start") holding a compact
// audio player. Both rows carry a sender avatar (public/user.svg for the
// user, public/vite.svg for the model), including the pending placeholder
// turn. One shared `useAudioPlayer` controller (pattern from the
// old library sheet) so only one clip plays at a time. Records arrive
// newest-first from GET /api/audio and are reversed here so the oldest
// sits at the top. Re-fetches whenever `refreshKey` changes (new record,
// clear chat, ...). While a generation is in flight, `pending` ({ text })
// renders a placeholder turn at the bottom — the user's text plus a
// shimmering "Synthesizing…" reply; the real record pops in on completion
// (no streaming). Each reply carries a three-dot menu (revealed on hover
// over the reply block, keyboard-focusable) → "Show command" (if a command
// was stored) → dialog rendering `CommandBlock`, and "Download audio"
// (always available). User rows carry the same three-dot menu → "Copy
// message" (clipboard) and "Edit prompt" (puts the text back into the
// composer via `onEditPrompt`, caret at the end). Reports its record count
// upward via `onCountChange` so App can hide the header's "Clear chat"
// button when there is nothing to delete.

import { CommandBlock } from "@/components/command-block"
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"
import { Spinner } from "@/components/ui/spinner"
import { useAudioPlayer } from "@/hooks/use-audio-player"
import { listAudio } from "@/lib/api"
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
import { useEffect, useRef, useState } from "react"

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
// a native alert (settled feedback mechanism, docs/decisions.md
// "Readiness checks" #1). The menu item is never disabled — the alert
// IS the UX.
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

export function ChatThread({
  refreshKey = 0,
  pending = null,
  onEditPrompt,
  onCountChange,
}) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [playingId, setPlayingId] = useState(null)
  // Record whose "Show command" dialog is open (three-dot menu on replies).
  const [commandRecord, setCommandRecord] = useState(null)
  // Record loaded into the shared player. The hook owns the audio element,
  // so playback survives a row unmounting on re-fetch.
  const [activeId, setActiveId] = useState(null)
  const activeIdRef = useRef(null)

  const player = useAudioPlayer({
    src: records.find((r) => r.id === activeId)?.url,
    // New src auto-plays (play button on another record); re-clicking the
    // active record goes through player.toggle() instead.
    autoPlay: true,
    onPlay: () => setPlayingId(activeIdRef.current),
    onPause: () =>
      setPlayingId((id) => (id === activeIdRef.current ? null : id)),
    onEnded: () =>
      setPlayingId((id) => (id === activeIdRef.current ? null : id)),
    onError: () =>
      setPlayingId((id) => (id === activeIdRef.current ? null : id)),
  })

  function togglePlay(record) {
    if (activeIdRef.current === record.id) {
      player.toggle()
      return
    }
    activeIdRef.current = record.id
    setActiveId(record.id)
  }

  // Stop playback if the active record disappears (e.g. clear chat).
  useEffect(() => {
    if (activeId && !records.some((r) => r.id === activeId)) {
      player.pause()
      activeIdRef.current = null
      setActiveId(null)
      setPlayingId(null)
    }
  }, [records, activeId, player])

  // Report the record count upward (App hides the "Clear chat" button when
  // there is nothing to delete).
  useEffect(() => {
    onCountChange?.(records.length)
  }, [records, onCountChange])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const items = await listAudio()
        if (!cancelled) setRecords(items)
      } catch {
        // Listing failure is non-fatal; App's backend-unreachable Alert
        // covers the unreachable case.
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [refreshKey])

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner className="size-5" />
      </div>
    )
  }

  if (records.length === 0 && !pending) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <img src="/vite.svg" alt="Welcome" />
          </EmptyMedia>
          <EmptyTitle>Welcome to the chat</EmptyTitle>
          <EmptyDescription>
            Type something in the composer and the generated audio will show up
            here as a reply.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  // The API lists newest-first; the thread renders oldest at the top.
  const turns = [...records].reverse()

  return (
    <>
      <MessageScrollerProvider autoScroll>
        <MessageScroller>
          {/* This outline none will not show a border like line when i click on the thread area and click d to toggle the light/dark mode. befor this, that would show a border like line and after this, it just stopped showing that line */}
          <MessageScrollerViewport className="outline-none">
            <MessageScrollerContent className="px-4 py-6">
              {turns.map((record) => {
                const time = formatTime(record.createdAt)
                const meta = [
                  // Capitalize each dash-separated segment: model name plus
                  // the model/mmproj quant suffixes (f32, q8_0, ...) are all
                  // lowercase in the id. Voice is already pretty.
                  record.modelId &&
                    record.modelId
                      .split("-")
                      .map(
                        (part) => part.charAt(0).toUpperCase() + part.slice(1)
                      )
                      .join("-"),
                  record.voice ? prettyVoice(record.voice) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")
                return (
                  <MessageScrollerItem
                    key={record.id}
                    messageId={record.id}
                    scrollAnchor
                  >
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
                                        navigator.clipboard.writeText(
                                          record.text
                                        )
                                      }
                                    >
                                      <CopyIcon />
                                      Copy message
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        onEditPrompt?.(record.text)
                                      }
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
                              player={
                                activeId === record.id ? player : IDLE_PLAYER
                              }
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
                                {...(activeId === record.id
                                  ? {}
                                  : {
                                      disabled: false,
                                      onClick: () => togglePlay(record),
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
                                      onClick={() => setCommandRecord(record)}
                                    >
                                      <TerminalIcon />
                                      Show command
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onClick={() => downloadAudio(record)}
                                  >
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
              })}
              {/* Placeholder turn while generating: the user's text is shown
                immediately, the reply is a shimmering stub until the record
                arrives via `refreshKey`. */}
              {pending && (
                <MessageScrollerItem messageId="pending" scrollAnchor>
                  <MessageGroup>
                    <Message align="end">
                      <MessageAvatar>
                        <Avatar>
                          <AvatarImage src="/user.svg" alt="You" />
                          <AvatarFallback>You</AvatarFallback>
                        </Avatar>
                      </MessageAvatar>
                      <MessageContent>
                        <Bubble align="end">
                          <BubbleContent className="whitespace-pre-line">
                            {pending.text}
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                    <Message align="start">
                      <MessageAvatar>
                        <Avatar>
                          <AvatarImage src="/vite.svg" alt="Model" />
                          <AvatarFallback>AI</AvatarFallback>
                        </Avatar>
                      </MessageAvatar>
                      <MessageContent>
                        <Bubble align="start" variant="muted">
                          <BubbleContent>
                            <span className="shimmer">Synthesizing…</span>
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  </MessageGroup>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
      {/* Shared "Show command" dialog — one instance, fed by whichever
        record's menu item was clicked. */}
      <Dialog
        open={commandRecord !== null}
        onOpenChange={(open) => {
          if (!open) setCommandRecord(null)
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Command</DialogTitle>
          </DialogHeader>
          {commandRecord && <CommandBlock command={commandRecord.command} />}
        </DialogContent>
      </Dialog>
    </>
  )
}

export default ChatThread
