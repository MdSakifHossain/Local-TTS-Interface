// @ts-nocheck
// Error boundary: catches render/lifecycle errors in the subtree below it
// and shows a friendly fallback instead of blanking the page (React
// unmounts the whole tree on an uncaught render error). Error boundaries
// must be class components — this is the only class in the codebase.
// Mounted twice: around <App /> in main.tsx (catches anything in the app
// shell) and around <ChatThread /> in App.tsx (a chat-only crash degrades
// to a fallback in the thread area while the header + composer keep
// working). Boundaries do NOT catch event-handler or async errors.

import { TriangleAlertIcon } from "lucide-react"
import { Component } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

export class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, errorInfo) {
    // Full stack goes to the console for debugging; the fallback only shows
    // the message.
    console.error("ErrorBoundary caught an error:", error, errorInfo)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children

    return (
      <div className="flex min-h-svh flex-1 items-center justify-center p-6">
        <Alert variant="destructive" className="max-w-xl">
          <TriangleAlertIcon />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>
            The interface hit an unexpected error. Your messages and generated
            audio are safe on the server — reloading the page usually fixes
            it.
            <span className="mt-2 block font-mono text-xs break-all text-muted-foreground">
              {error.message || String(error)}
            </span>
          </AlertDescription>
          <Button
            variant="outline"
            size="sm"
            className="col-start-2 mt-2 w-fit"
            onClick={() => window.location.reload()}
          >
            Reload
          </Button>
        </Alert>
      </div>
    )
  }
}

export default ErrorBoundary