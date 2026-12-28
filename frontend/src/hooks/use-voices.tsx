// @ts-nocheck
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { ManageVoicesDialog } from "@/components/manage-voices-dialog"
import { useBackend } from "@/hooks/use-backend"
import { listVoices } from "@/lib/api"

// Sentinel option in InputBox's voice select that isn't a voice — picking
// it opens the manage-voices dialog (the controlled select snaps back to
// the real value).
export const MANAGE_VOICES = "__manage__"

/**
 * Cloned-voice library + manage-voices dialog, shared app-wide (mirrors
 * `ComposerProvider`). Owns the `voices` list — `listVoices()` fetched
 * best-effort when the selected model supports voice cloning (a failed
 * listing just leaves the list empty; the composer keeps working) — and an
 * `open`/`setOpen` pair for the dialog. Renders `<ManageVoicesDialog>`
 * exactly once (its single render site, like `DialogManager`), so Manage
 * Voices can be opened from anywhere (palette, voice selector). Uploads /
 * deletions / renames mutate the list in place; `lastEvent`
 * (`{ type: "uploaded" | "deleted", record } | null`) is the signal that
 * drives InputBox's selection side effects — auto-selecting a fresh upload
 * and falling back to the model default when the selected voice is
 * deleted. The voice selection itself stays in InputBox ("local state
 * stays local", docs/decisions.md).
 */
const VoicesContext = createContext(null)

export function VoicesProvider({ children }) {
  const { selected } = useBackend()
  // The library is only listed for voice-cloning models (the list itself
  // is global — the backend resolves cloned ids at speak time).
  const canClone = Boolean(selected?.voiceCloning)
  const [voices, setVoices] = useState([])
  const [open, setOpen] = useState(false)
  const [lastEvent, setLastEvent] = useState(null)

  // Fetch on mount for cloning models (best-effort — a failed listing just
  // leaves the list empty, the composer keeps working). Uploads are
  // prepended in place and deletions/renames update in place, so no
  // re-fetch is needed after a model switch.
  useEffect(() => {
    if (!canClone) return
    let cancelled = false
    listVoices()
      .then((list) => {
        if (!cancelled) setVoices(list)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [canClone])

  const value = useMemo(
    () => ({ voices, open, setOpen, lastEvent }),
    [voices, open, lastEvent]
  )

  return (
    <VoicesContext.Provider value={value}>
      {children}
      {/* The dialog's single render site (same idea as DialogManager):
          openable from anywhere via the provider's setOpen. */}
      <ManageVoicesDialog
        open={open}
        onOpenChange={setOpen}
        voices={voices}
        onUploaded={(record) => {
          // Newest first — the fresh record goes on top; signal InputBox
          // to auto-select it ("upload it, then speak with it").
          setVoices((prev) => [record, ...prev])
          setLastEvent({ type: "uploaded", record })
        }}
        onDeleted={(record) => {
          setVoices((prev) => prev.filter((v) => v.id !== record.id))
          // Signal InputBox: if the deleted voice was selected, fall back
          // to the model default (or "" — the engine default for
          // chatterbox).
          setLastEvent({ type: "deleted", record })
        }}
        onRenamed={(record) => {
          // Replace the record in place — the id (and the selection)
          // don't change, only the display name.
          setVoices((prev) =>
            prev.map((v) => (v.id === record.id ? record : v))
          )
        }}
      />
    </VoicesContext.Provider>
  )
}

/** The voices context from the nearest `VoicesProvider`. */
export function useVoices() {
  const ctx = useContext(VoicesContext)
  if (!ctx) throw new Error("useVoices must be used within VoicesProvider")
  return ctx
}