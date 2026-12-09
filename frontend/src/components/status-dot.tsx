// @ts-nocheck
import { cn } from "@/lib/utils"

// Single source of truth for status → colors. Don't pass colors in; extend this map.
const STATUS_STYLES = {
  running: { dot: "bg-green-500", ping: "bg-green-400", label: "Running" },
  stopped: { dot: "bg-amber-500", ping: null, label: "Stopped" },
}

// Ping only when running (ping = alive/active); stopped is a static dot.
export function StatusDot({ status, animate = true, className }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.stopped
  return (
    <span
      className={cn("relative flex size-3", className)}
      role="status"
      aria-label={style.label}
      title={style.label}
    >
      {style.ping && animate && (
        <span
          className={cn(
            "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping motion-reduce:animate-none",
            style.ping,
          )}
        />
      )}
      <span className={cn("relative inline-flex size-3 rounded-full", style.dot)} />
    </span>
  )
}