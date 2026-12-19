// @ts-nocheck
// Chat thread: renders one `MessageRow` per backend audio record (the turn
// itself lives in components/message-row.tsx) plus the pending placeholder
// turn while a generation is in flight. Owns the shared audio player (one
// clip at a time) and the "Show command" dialog. Records, the initial
// fetch, re-fetches (`refresh()` after a generation or clear chat), and
// `pending` live in `ChatProvider` — see hooks/use-chat.tsx; this component
// only consumes them. The API lists newest-first; the thread reverses the
// list so the oldest turn sits at the top.

import { CommandBlock } from "@/components/command-block"
import { MessageRow } from "@/components/message-row"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import { useChat } from "@/hooks/use-chat"
import { useEffect, useRef, useState } from "react"

export function ChatThread() {
  // Records + initial/re-fetches + the pending placeholder live in
  // ChatProvider (hooks/use-chat.tsx).
  const { records, loading, pending } = useChat()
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
              {turns.map((record) => (
                <MessageRow
                  key={record.id}
                  record={record}
                  player={player}
                  active={activeId === record.id}
                  onTogglePlay={togglePlay}
                  onShowCommand={setCommandRecord}
                />
              ))}
              {/* Placeholder turn while generating: the user's text is shown
                immediately, the reply is a shimmering stub until the record
                arrives via ChatProvider's `refresh()`. */}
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