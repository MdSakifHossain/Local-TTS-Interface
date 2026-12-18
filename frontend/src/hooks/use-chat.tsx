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
 * architecture", step 6). Owns the audio records (`GET /api/audio`), the
 * initial fetch, the derived record `count`, and a `refresh()` that
 * re-fetches the list (after a generation or a clear chat).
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

  const value = useMemo(
    () => ({ records, loading, count: records.length, refresh }),
    [records, loading, refresh]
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