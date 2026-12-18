// @ts-nocheck
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import { getHealth, listModels } from "@/lib/api"

/**
 * Backend state shared across the app (docs/decisions.md "Frontend state
 * architecture", step 5). Owns the health probe, the model list, which model
 * is selected, and a `refresh()` that re-fetches health + models together.
 *
 * `refresh()` resolves with the fresh `{ health, models }` on success, or
 * `null` when the backend is unreachable (it records `backendError` and never
 * throws — same contract the old App-level refresh had, so callers such as
 * the 503 handler can branch on the result instead of catching).
 */
const BackendContext = createContext(null)

export function BackendProvider({ children }) {
  const [health, setHealth] = useState(null)
  const [models, setModels] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [backendError, setBackendError] = useState(null)

  const refresh = useCallback(async () => {
    try {
      const [h, m] = await Promise.all([getHealth(), listModels()])
      setHealth(h)
      setModels(m)
      setBackendError(null)
      return { health: h, models: m }
    } catch (err) {
      setBackendError(err.message)
      return null
    }
  }, [])

  // Initial load. `refresh` never throws, so no catch is needed here.
  useEffect(() => {
    refresh()
  }, [refresh])

  // The picker drives the speak panel; the first model is selected by
  // default until the user picks another one.
  const selected = useMemo(
    () => models.find((m) => m.id === selectedId) ?? models[0] ?? null,
    [models, selectedId]
  )

  const value = useMemo(
    () => ({
      health,
      models,
      selectedId,
      setSelectedId,
      backendError,
      refresh,
      selected,
    }),
    [health, models, selectedId, backendError, refresh, selected]
  )

  return (
    <BackendContext.Provider value={value}>{children}</BackendContext.Provider>
  )
}

/** The backend context from the nearest `BackendProvider`. */
export function useBackend() {
  const ctx = useContext(BackendContext)
  if (!ctx) throw new Error("useBackend must be used within BackendProvider")
  return ctx
}