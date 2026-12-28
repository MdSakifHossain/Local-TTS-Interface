// @ts-nocheck
// Manage-voices dialog for the voice-cloning library: preview (play),
// rename, and delete existing clips, plus a stacked upload dialog (name +
// wav/mp3 clip -> POST /api/voices) opened via the header's + button.
// Rendered (controlled) exactly once by
// `VoicesProvider` (`src/hooks/use-voices.tsx`), like DialogManager
// renders the manager dialogs — openable from anywhere via the provider's
// `setOpen`. The voices list is owned by the provider: fresh uploads are
// prepended via `onUploaded` (+ a `lastEvent` signal that has InputBox
// auto-select the record), deletions via `onDeleted` (remove; InputBox
// falls back to the model default if it was the selected voice), and
// renames via `onRenamed` (replace the record in place). On upload failure
// the upload dialog stays open so the name/file can be fixed (backend
// message says what went wrong: 409 duplicate name, 413 over the 25 MB
// cap, ...); on success only the upload dialog closes — the list stays
// open with the new voice prepended.
// Per-row actions live in a three-dot dropdown (same pattern as message-row's menus): Rename opens a
// small stacked dialog with a pre-filled name field; Delete keeps the
// confirm() flow. The upload dialog stacks the same way (inline in this
// file, local state — no new component file).
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { deleteVoice, renameVoice, uploadVoice } from "@/lib/api"
import { confirm } from "@/lib/dialog-manager"
import { notify } from "@/lib/notify"
import {
  MoreVerticalIcon,
  PencilIcon,
  Play,
  PlusIcon,
  Square,
  Trash2Icon,
  Upload,
} from "lucide-react"
import { useRef, useState } from "react"

// Mirrors the backend's accepted MIME aliases so the picker only offers
// files the library will take (wav/mp3 only, 25 MB cap enforced server-side).
const ACCEPT = "audio/wav,audio/x-wav,audio/wave,audio/mpeg,audio/mp3,.wav,.mp3"

export function ManageVoicesDialog({
  open,
  onOpenChange,
  voices,
  onUploaded,
  onDeleted,
  onRenamed,
}) {
  const [name, setName] = useState("")
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  // Rename: the record whose rename dialog is open (null = closed) plus
  // its pre-filled name field. The dialog stays open on failure (e.g. 409
  // duplicate name) so the name can be fixed.
  const [renaming, setRenaming] = useState(null)
  const [renameName, setRenameName] = useState("")
  const [renamingBusy, setRenamingBusy] = useState(false)
  // Upload: stacked dialog on top of the list dialog, opened via the
  // header's + button. Stays open on failure so the name/file can be
  // fixed; success closes only this dialog.
  const [uploadOpen, setUploadOpen] = useState(false)
  const fileInputRef = useRef(null)
  // Preview: one shared <audio> element, one clip at a time; `playingId`
  // tracks which row shows the stop icon.
  const audioRef = useRef(null)
  const [playingId, setPlayingId] = useState(null)

  function stopPreview() {
    audioRef.current?.pause()
    setPlayingId(null)
  }

  function handleClose(nextOpen) {
    if (!nextOpen) {
      // Start clean next time the dialog opens.
      setName("")
      setFile(null)
      setUploading(false)
      stopPreview()
    }
    onOpenChange(nextOpen)
  }

  function togglePreview(record) {
    const audio = audioRef.current
    if (!audio) return
    if (playingId === record.id) {
      stopPreview()
      return
    }
    audio.src = record.url
    audio.play().catch(() => {
      // A failed stream (e.g. the file vanished) shouldn't leave a stuck
      // play icon.
      setPlayingId(null)
      notify("error", `Could not play "${record.name}".`)
    })
    setPlayingId(record.id)
  }

  function closeUpload() {
    setUploadOpen(false)
    // Start clean next time the upload dialog opens.
    setName("")
    setFile(null)
    setUploading(false)
  }

  function openRename(record) {
    setRenaming(record)
    setRenameName(record.name)
  }

  function closeRename() {
    setRenaming(null)
    setRenameName("")
    setRenamingBusy(false)
  }

  async function handleRename() {
    const nextName = renameName.trim()
    if (!renaming || !nextName || renamingBusy) return
    setRenamingBusy(true)
    try {
      const record = await renameVoice(renaming.id, nextName)
      notify("success", `Renamed to "${record.name}".`)
      onRenamed(record)
      closeRename()
    } catch (err) {
      // e.g. 409 duplicate name — the backend message says what went
      // wrong; the rename dialog stays open so the name can be fixed.
      notify("error", err.message, { title: "Rename failed" })
    } finally {
      setRenamingBusy(false)
    }
  }

  async function handleDelete(record) {
    const ok = await confirm({
      title: `Delete "${record.name}"?`,
      description: "The clip is removed from the voice library. This can't be undone.",
    })
    if (!ok) return
    try {
      await deleteVoice(record.id)
      if (playingId === record.id) stopPreview()
      notify("success", `"${record.name}" was deleted.`)
      onDeleted(record)
    } catch (err) {
      notify("error", err.message, { title: "Delete failed" })
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim() || !file || uploading) return
    setUploading(true)
    try {
      const record = await uploadVoice({ name: name.trim(), file })
      notify("success", `"${record.name}" is ready to use.`)
      onUploaded(record)
      // Close only the upload dialog — the list stays open with the new
      // voice prepended.
      closeUpload()
    } catch (err) {
      notify("error", err.message, { title: "Upload failed" })
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
    <Dialog open={open} onOpenChange={handleClose}>
      {/* List-only dialog: no close X (Esc + backdrop still close); the
          + button takes the top-right corner. */}
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Manage voices</DialogTitle>
        </DialogHeader>
        {/* + button — top-right of the header; opens the stacked upload
            dialog. Only when the list has voices — the empty state shows
            its own big button instead. */}
        {voices.length > 0 && (
          <Button
            type="button"
            variant="default"
            size="icon-sm"
            className="absolute top-4 right-4"
            onClick={() => setUploadOpen(true)}
            aria-label="Upload voice"
          >
            <PlusIcon />
          </Button>
        )}
        <div className="flex flex-col gap-6">
          {voices.length === 0 ? (
            <div className="flex justify-center py-8">
              <Button
                type="button"
                size="lg"
                onClick={() => setUploadOpen(true)}
              >
                <Upload data-icon="inline-start" />
                Upload voice
              </Button>
            </div>
          ) : (
              <ul className="flex flex-col gap-1">
                {voices.map((voice) => (
                  <li key={voice.id} className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => togglePreview(voice)}
                      aria-label={
                        playingId === voice.id
                          ? `Stop playing ${voice.name}`
                          : `Play ${voice.name}`
                      }
                    >
                      {playingId === voice.id ? <Square /> : <Play />}
                    </Button>
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {voice.name}
                    </span>
                    {/* Three-dot menu — same pattern as message-row's
                      per-row menus: Rename (stacked dialog) + Delete
                      (confirm() flow). */}
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-muted-foreground"
                            aria-label={`Options for ${voice.name}`}
                          />
                        }
                      >
                        <MoreVerticalIcon className="size-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => openRename(voice)}>
                          <PencilIcon />
                          Rename
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive focus:text-destructive"
                          onClick={() => handleDelete(voice)}
                        >
                          <Trash2Icon />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            )}
          {/* Hidden preview player — one element shared by all rows. */}
          <audio
            ref={audioRef}
            onEnded={() => setPlayingId(null)}
            onError={() => setPlayingId(null)}
            className="hidden"
          />
        </div>
      </DialogContent>
    </Dialog>

    {/* Rename dialog — stacked on top of the manage-voices dialog
        (like the delete confirm). Pre-filled name field; OK renames,
        failure keeps it open. */}
      <Dialog open={renaming != null} onOpenChange={(nextOpen) => {
        if (!nextOpen) closeRename()
      }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename voice</DialogTitle>
            <DialogDescription>
              Rename "{renaming?.name}". Only the display name changes —
              the clip file is untouched.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              handleRename()
            }}
          >
            <Input
              autoFocus
              value={renameName}
              onChange={(event) => setRenameName(event.target.value)}
              aria-label="New name"
            />
            <DialogFooter className="mt-4">
              <Button type="button" variant="outline" onClick={closeRename}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={renamingBusy || !renameName.trim()}
              >
                {renamingBusy ? "Renaming…" : "OK"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

    {/* Upload dialog — stacked on top of the manage-voices dialog (same
        inline pattern as the rename dialog). Opened via the header's +
        button; success closes only this dialog (the list stays open with
        the new voice prepended), failure keeps it open. */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) closeUpload()
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Upload voice</DialogTitle>
            <DialogDescription>
              wav or mp3, up to 25 MB.
            </DialogDescription>
          </DialogHeader>
          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="voice-name">Name</FieldLabel>
                <Input
                  id="voice-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Mom"
                />
              </Field>
              <Field>
                <FieldLabel>Clip</FieldLabel>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(event) => setFile(event.target.files?.[0] ?? null)}
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload data-icon="inline-start" />
                    {file ? "Change file…" : "Choose file…"}
                  </Button>
                  <span className="min-w-0 truncate text-sm text-muted-foreground">
                    {file ? file.name : "No file chosen"}
                  </span>
                </div>
                <FieldDescription>
                  Use a clear clip of at least 3 seconds — shorter clips fail
                  silently on some models (ZONOS3).
                </FieldDescription>
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={closeUpload}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={uploading || !name.trim() || !file}
              >
                {uploading ? "Uploading…" : "Upload"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  )
}