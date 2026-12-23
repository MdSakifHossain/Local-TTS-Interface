// @ts-nocheck
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react"

/**
 * Composer draft state shared across the app (docs/decisions.md "Frontend
 * state architecture", step 8). Owns the textarea draft `text` (one shared
 * draft, so switching models keeps what was typed) and a `focusToken`
 * counter: `requestFocus()` bumps it, and SpeakComposer's effect reacts to the
 * change by focusing the textarea with the caret at the end — this replaces
 * the old `getElementById("speak-text")` + `setTimeout(0)` hack.
 * ChatThread's "Edit prompt" calls `setText(text)` + `requestFocus()`.
 */
const ComposerContext = createContext(null)

export function ComposerProvider({ children }) {
  // One shared draft, so switching models keeps what was typed.
  const [text, setText] = useState("")
  // Bumped whenever something asks the composer to take focus; SpeakComposer
  // focuses its textarea when the token changes (not on mount).
  const [focusToken, setFocusToken] = useState(0)

  const requestFocus = useCallback(() => setFocusToken((t) => t + 1), [])

  const value = useMemo(
    () => ({ text, setText, focusToken, requestFocus }),
    [text, focusToken, requestFocus]
  )

  return (
    <ComposerContext.Provider value={value}>{children}</ComposerContext.Provider>
  )
}

/** The composer context from the nearest `ComposerProvider`. */
export function useComposer() {
  const ctx = useContext(ComposerContext)
  if (!ctx) throw new Error("useComposer must be used within ComposerProvider")
  return ctx
}