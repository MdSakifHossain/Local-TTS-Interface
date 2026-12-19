// @ts-nocheck
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { listAudio } from "@/lib/api"

/**
 * Chat state shared across the app (docs/decisions.md "Frontend state
 * architecture", steps 6–7). Owns the audio records (`GET /api/audio`), the
 * initial fetch, the derived record `count`, a `refresh()` that re-fetches
 * the list (after a generation or a clear chat), and `pending` — the text
 * submitted when generation started (`{ text } | null`) that the pending
 * placeholder turn shows while the record is in flight.
 *
 * `refresh()` is best-effort and never throws — a listing failure is
 * non-fatal (App's backend-unreachable Alert covers the unreachable
 * case), same contract the old ChatThread fetch effect had. It does not
 * flip `loading` back on, so re-fetches never flash the spinner.
 */
const ChatContext = createContext(null)

export function ChatProvider({ children }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  // Text submitted when generation started — the pending placeholder turn
  // shows it while the record is in flight (null = idle).
  const [pending, setPending] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const items = await listAudio()
      setRecords(items)
    } catch {
      // Listing failure is non-fatal; App's backend-unreachable Alert
      // covers the unreachable case.
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial load.
  useEffect(() => {
    refresh()
  }, [refresh])

  const clearPending = useCallback(() => setPending(null), [])

  const value = useMemo(
    () => ({ records, loading, count: records.length, refresh, pending, setPending, clearPending }),
    [records, loading, refresh, pending, clearPending]
  )

  return (
    <ChatContext.Provider value={value}>{children}</ChatContext.Provider>
  )
}

/** The chat context from the nearest `ChatProvider`. */
export function useChat() {
  const ctx = useContext(ChatContext)
  if (!ctx) throw new Error("useChat must be used within ChatProvider")
  return ctx
}