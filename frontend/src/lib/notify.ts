// @ts-nocheck
// Thin sugar over the shadcn toast manager (docs/decisions.md "Toast
// notifications") so call sites read notify("error", "...") instead of
// hand-building toast.add() options. `message` becomes the toast
// description and may be any INLINE ReactNode — Base UI renders the
// description inside a <p>, so no block elements (div/ul/p/CommandBlock)
// inside it (React dev-mode nesting warnings). Options: title, timeout
// (ms; 0 = persistent, default 5000), priority ("low"/"high").
import { toast } from "@/components/ui/toast"

export function notify(type, message, { title, timeout = 5000, priority = "low" } = {}) {
  toast.add({ type, title, description: message, timeout, priority })
}