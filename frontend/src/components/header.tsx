// @ts-nocheck
import { ClearChat } from "@/components/clear-chat"
import { Badge } from "./ui/badge"
import { useBackend } from "@/hooks/use-backend"

// App shell header: logo/title, ClearChat, and the API-version badge
// (`offline` / `connecting…` while health is unknown).
export function Header() {
  const { health, backendError } = useBackend()

  return (
    <header className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <img src="/vite.svg" alt="" className="size-12" />
        <h1 className="text-3xl font-bold tracking-tight">Local TTS</h1>
      </div>
      <div className="flex items-center gap-2">
        <ClearChat />
        {health ? (
          <Badge variant="secondary">API v{health.version}</Badge>
        ) : (
          <Badge variant="outline">
            {backendError ? "offline" : "connecting…"}
          </Badge>
        )}
      </div>
    </header>
  )
}