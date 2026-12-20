// @ts-nocheck
import { Button } from "@/components/ui/button"
import { useChat } from "@/hooks/use-chat"
import { clearAudio } from "@/lib/api"
import { confirm } from "@/lib/dialog-manager"
import { notify } from "@/lib/notify"
import { Trash2Icon } from "lucide-react"
import { useEffect } from "react"

// "Clear chat" flow, fully self-contained: the ghost trash button (header,
// hidden when the chat is empty), the Ctrl+Shift+D shortcut, and the
// destructive action — App just renders <ClearChat />. The confirmation is
// the imperative manager's confirm(): the dialog closes on confirm and the
// async work + toasts happen here (no in-dialog busy state).
export function ClearChat() {
  const { count, refresh } = useChat()

  // Destructive: DELETE /api/audio wipes every record. confirm() resolves
  // true only when the user confirms (false = cancel/dismiss → no-op). On
  // success, refresh the chat context (empty list) and confirm with a
  // success toast; a failure surfaces as an error toast.
  async function handleClear() {
    const ok = await confirm({
      title: "Clear chat?",
      description:
        "All messages and generated audio will be deleted. This cannot be undone.",
      confirmLabel: "Clear chat",
    })
    if (!ok) return
    try {
      await clearAudio()
      refresh()
      notify("success", "All messages and generated audio deleted.")
    } catch (err) {
      notify("error", err.message, { title: "Clear chat failed" })
    }
  }

  // Ctrl+Shift+D runs the same flow as clicking the button. Gated on the
  // record count like the button itself: nothing to delete → no-op.
  useEffect(() => {
    function onKeyDown(e) {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "d") {
        e.preventDefault()
        if (count > 0) handleClear()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [count])

  return count > 0 ? (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Clear chat"
      onClick={handleClear}
    >
      <Trash2Icon />
    </Button>
  ) : null
}
