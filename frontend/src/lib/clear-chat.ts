// @ts-nocheck
import { clearAudio } from "@/lib/api"
import { confirm } from "@/lib/dialog-manager"
import { notify } from "@/lib/notify"

// Shared "clear chat" flow, used by the header button + Ctrl+Shift+D
// shortcut (components/clear-chat.tsx) and the command palette item.
// `refresh` is ChatProvider's refresh (from useChat()) — passed in so this
// stays a plain function, not a hook. The confirmation is the imperative
// manager's confirm(): the dialog closes on confirm and the async work +
// toasts happen here (no in-dialog busy state).
export async function clearChat(refresh) {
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