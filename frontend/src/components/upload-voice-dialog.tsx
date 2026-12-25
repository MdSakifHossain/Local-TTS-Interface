// @ts-nocheck
// Upload dialog for the voice-cloning library: a name plus a wav/mp3 clip
// -> POST /api/voices. Rendered (controlled) by InputBox for models with
// `voiceCloning`; the fresh record is handed back via `onUploaded` so the
// voice selector can refresh and auto-select it. On failure the dialog
// stays open so the name/file can be fixed (backend message says what
// went wrong: 409 duplicate name, 413 over the 25 MB cap, ...).
import { Button } from "@/components/ui/button"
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
import { uploadVoice } from "@/lib/api"
import { notify } from "@/lib/notify"
import { Upload } from "lucide-react"
import { useRef, useState } from "react"

// Mirrors the backend's accepted MIME aliases so the picker only offers
// files the library will take (wav/mp3 only, 25 MB cap enforced server-side).
const ACCEPT = "audio/wav,audio/x-wav,audio/wave,audio/mpeg,audio/mp3,.wav,.mp3"

export function UploadVoiceDialog({ open, onOpenChange, onUploaded }) {
  const [name, setName] = useState("")
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  function handleClose(nextOpen) {
    if (!nextOpen) {
      // Start clean next time the dialog opens.
      setName("")
      setFile(null)
      setUploading(false)
    }
    onOpenChange(nextOpen)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!name.trim() || !file || uploading) return
    setUploading(true)
    try {
      const record = await uploadVoice({ name: name.trim(), file })
      notify("success", `"${record.name}" is ready to use.`)
      onUploaded(record)
      handleClose(false)
    } catch (err) {
      notify("error", err.message, { title: "Upload failed" })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload voice</DialogTitle>
          <DialogDescription>
            Clone a voice from a short recording (wav or mp3, up to 25 MB).
          </DialogDescription>
        </DialogHeader>
        <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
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
            <Button
              type="button"
              variant="outline"
              onClick={() => handleClose(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={uploading || !name.trim() || !file}>
              {uploading ? "Uploading…" : "Upload"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
