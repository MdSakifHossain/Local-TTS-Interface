// @ts-nocheck
// Chat thread: one turn per backend audio record — the user's text row
// (align="end") followed by a placeholder reply row (align="start") that
// step 8 fills with the audio player. Records arrive newest-first from
// GET /api/audio and are reversed here so the oldest sits at the top.
// Re-fetches whenever `refreshKey` changes (new record, clear chat, ...).

import { Bubble, BubbleContent } from "@/components/ui/bubble"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Message,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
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
import { listAudio } from "@/lib/api"
import { formatTime } from "@/lib/format"
import { prettyVoice } from "@/lib/voices"
import { useEffect, useState } from "react"

export function ChatThread({ refreshKey = 0 }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)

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

  if (records.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>No messages yet</EmptyTitle>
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
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent className="px-4 py-6">
            {turns.map((record) => {
              const meta = [
                record.modelId,
                record.voice ? prettyVoice(record.voice) : null,
                formatTime(record.createdAt),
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
                        <MessageContent>
                          <MessageHeader>You</MessageHeader>
                          <Bubble align="end">
                            <BubbleContent>{record.text}</BubbleContent>
                          </Bubble>
                          <MessageFooter>{meta}</MessageFooter>
                        </MessageContent>
                      </Message>
                    )}
                    <Message align="start">
                      <MessageContent>
                        <Bubble align="start" variant="muted">
                          <BubbleContent className="text-muted-foreground">
                            Audio placeholder
                          </BubbleContent>
                        </Bubble>
                      </MessageContent>
                    </Message>
                  </MessageGroup>
                </MessageScrollerItem>
              )
            })}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}

export default ChatThread
