// @ts-nocheck
import { AudioRecordRow } from "@/components/audio-record-row"
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { clearAudio, deleteAudio } from "@/lib/api"
import { RotateCcwClock, Trash2 } from "lucide-react"
import { useEffect, useRef, useState } from "react"

export function LibrarySheet({ items, onItemsChange }) {
  const [open, setOpen] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState(null)
  // One expanded item at a time; all collapsed by default.
  const [expandedId, setExpandedId] = useState(null)
  const [playingId, setPlayingId] = useState(null)
  const [clearing, setClearing] = useState(false)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  const audioRefs = useRef({})
  // Standalone player for trigger-button playback. Collapsible content is
  // unmounted when collapsed, so its <audio> element can't be used.
  const triggerAudioRef = useRef(null)

  function togglePlay(record) {
    const current = triggerAudioRef.current
    if (current && current.dataset.recordId === record.id) {
      if (!current.paused) {
        current.pause()
        return
      }
      // Paused or ended: resume (play() restarts ended clips from 0).
      current.play().catch(() => {})
      return
    }
    current?.pause()
    // Avoid double playback with the content <audio> element, if mounted.
    audioRefs.current[record.id]?.pause()
    const audio = new Audio(record.url)
    audio.dataset.recordId = record.id
    audio.onplay = () => setPlayingId(record.id)
    audio.onpause = () => setPlayingId((id) => (id === record.id ? null : id))
    audio.onended = () => setPlayingId((id) => (id === record.id ? null : id))
    audio.onerror = () => setPlayingId((id) => (id === record.id ? null : id))
    triggerAudioRef.current = audio
    audio.play().catch(() => {})
  }

  // Stop playback if the current record disappears (e.g. deleted).
  useEffect(() => {
    const ids = new Set(items.map((i) => i.id))
    if (playingId && !ids.has(playingId)) {
      audioRefs.current[playingId]?.pause()
      triggerAudioRef.current?.pause()
      triggerAudioRef.current = null
      setPlayingId(null)
    }
  }, [items, playingId])

  async function handleClearAll() {
    setClearing(true)
    try {
      await clearAudio()
      triggerAudioRef.current?.pause()
      triggerAudioRef.current = null
      setPlayingId(null)
      setConfirmClearOpen(false)
      setOpen(false)
      await onItemsChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setClearing(false)
    }
  }

  async function handleDelete(id) {
    setBusyId(id)
    setError(null)
    try {
      await deleteAudio(id)
      await onItemsChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button variant="outline" size="lg">
            <RotateCcwClock data-icon="inline-start" /> Library ({items.length})
          </Button>
        }
      />
      <SheetContent side="right" className="max-w-xl! gap-0">
        <SheetHeader>
          <SheetTitle>Audio library</SheetTitle>
          <SheetDescription>
            Newest first · persisted by the backend
          </SheetDescription>
        </SheetHeader>
        <div className="flex items-center justify-end px-6 pb-6">
          <Button
            size="sm"
            variant="destructive"
            disabled={clearing || items.length === 0}
            onClick={() => setConfirmClearOpen(true)}
          >
            <Trash2 data-icon="inline-start" />
            Clear all
          </Button>
        </div>
        <ConfirmDialog
          open={confirmClearOpen}
          onOpenChange={setConfirmClearOpen}
          onConfirm={handleClearAll}
          confirming={clearing}
          title="Delete all audio?"
          description="This will permanently delete every audio file in your library. This cannot be undone."
        />
        <div className="flex flex-col gap-4 overflow-y-auto px-6 pb-6">
          {error && (
            <Alert variant="destructive">
              <AlertTitle>Delete failed</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {items.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>No audio yet</EmptyTitle>
                <EmptyDescription>
                  Synthesize something with the speak form and it will show up
                  here.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            items.map((record, i) => (
              <AudioRecordRow
                index={i}
                key={record.id}
                record={record}
                expanded={expandedId === record.id}
                onToggleExpand={(next) =>
                  setExpandedId(next ? record.id : null)
                }
                onTogglePlay={togglePlay}
                isPlaying={playingId === record.id}
                onDelete={handleDelete}
                busy={busyId === record.id}
                onAudioEl={(el) => {
                  if (el) audioRefs.current[record.id] = el
                  else delete audioRefs.current[record.id]
                }}
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
