// @ts-nocheck
import { ConfirmDialog } from "@/components/confirm-dialog"
import { Button } from "@/components/ui/button"
import { useChat } from "@/hooks/use-chat"
import { clearAudio } from "@/lib/api"
import { notify } from "@/lib/notify"
import { Trash2Icon } from "lucide-react"
import { useEffect, useState } from "react"

// "Clear chat" flow, fully self-contained: the ghost trash button (header,
// hidden when the chat is empty), the Ctrl+Shift+D shortcut, the open /
// confirming state, and the destructive action — App just renders <ClearChat />.
export function ClearChat() {
  const { count, refresh } = useChat()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)

  // Ctrl+Shift+D opens the dialog — same as clicking the button. Gated on
  // the record count like the button itself: nothing to delete → no-op.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        if (count > 0) setOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [count])

  // Destructive: DELETE /api/audio wipes every record. On success, close
  // the dialog, refresh the chat context (empty list), and confirm with a
  // success toast.
  async function handleConfirm() {
    setConfirming(true)
    try {
      await clearAudio()
      setOpen(false)
      refresh()
      notify("success", "All messages and generated audio deleted.")
    } catch (err) {
      notify("error", err.message, { title: "Clear chat failed" })
    } finally {
      setConfirming(false)
    }
  }

  return (
    <>
      {count > 0 && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear chat"
          onClick={() => setOpen(true)}
        >
          <Trash2Icon />
        </Button>
      )}
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        onConfirm={handleConfirm}
        confirming={confirming}
        title="Clear chat?"
        description="All messages and generated audio will be deleted. This cannot be undone."
        confirmLabel="Clear chat"
      />
    </>
  )
}
