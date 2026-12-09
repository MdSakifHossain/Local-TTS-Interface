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
import { useAudioPlayer } from "@/hooks/use-audio-player"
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
  // Record loaded into the shared player. The hook owns the audio element,
  // so playback survives the row's collapsible content unmounting.
  const [activeId, setActiveId] = useState(null)
  const activeIdRef = useRef(null)
  const [clearing, setClearing] = useState(false)
  const [confirmClearOpen, setConfirmClearOpen] = useState(false)
  // Record whose single delete is awaiting confirmation (null = closed).
  const [pendingDeleteId, setPendingDeleteId] = useState(null)

  const player = useAudioPlayer({
    src: items.find((i) => i.id === activeId)?.url,
    // New src auto-plays (header button on another record); re-clicking the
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

  // Stop playback if the current record disappears (e.g. deleted).
  useEffect(() => {
    const ids = new Set(items.map((i) => i.id))
    if (activeId && !ids.has(activeId)) {
      player.pause()
      activeIdRef.current = null
      setActiveId(null)
      setPlayingId(null)
    }
  }, [items, activeId, player])

  async function handleClearAll() {
    setClearing(true)
    try {
      await clearAudio()
      new Audio("/sfx/destruction.wav").play().catch(() => {})
      player.pause()
      activeIdRef.current = null
      setActiveId(null)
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
      new Audio("/sfx/destruction.wav").play().catch(() => {})
      setPendingDeleteId(null)
      await onItemsChange()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const pendingRecord = items.find((i) => i.id === pendingDeleteId)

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
        <ConfirmDialog
          open={pendingDeleteId !== null}
          onOpenChange={(next) => !next && setPendingDeleteId(null)}
          onConfirm={() => handleDelete(pendingDeleteId)}
          confirming={busyId === pendingDeleteId}
          title="Delete this audio?"
          description={
            pendingRecord
              ? `Permanently delete the recording from ${pendingRecord.filename}? This cannot be undone.`
              : "This cannot be undone."
          }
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
                onDelete={(id) => setPendingDeleteId(id)}
                busy={busyId === record.id}
                player={player}
                isActive={activeId === record.id}
              />
            ))
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
