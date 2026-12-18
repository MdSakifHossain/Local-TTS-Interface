// @ts-nocheck
import { useEffect, useState } from "react"
import { getModelStatus } from "@/lib/api"

// How often the model's busy/queue status is refreshed.
const STATUS_POLL_MS = 2000

/**
 * Polls the model's `/status` payload (`{ busy, queue }` — the backend's
 * view of the one-shot generation queue) every 2 s. Returns the latest
 * payload, or null before the first response arrives or while the backend
 * is unreachable. Best-effort: fetch errors are swallowed — the App-level
 * health alert covers an unreachable backend.
 */
export function useModelStatus(modelId) {
  const [status, setStatus] = useState(null)

  useEffect(() => {
    if (!modelId) return undefined
    let cancelled = false
    async function poll() {
      try {
        const next = await getModelStatus(modelId)
        if (!cancelled) setStatus(next)
      } catch {
        // Best-effort indicator.
      }
    }
    poll()
    const timer = setInterval(poll, STATUS_POLL_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [modelId])

  return status
}