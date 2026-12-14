// @ts-nocheck
import { cn } from "@/lib/utils"

// Single source of truth for status → colors. Don't pass colors in; extend this map.
// One-shot generations (docs/decisions.md #3): a model is either generating
// right now or idle — there is no "running" process state anymore.
const STATUS_STYLES = {
  generating: { dot: "bg-green-500", ping: "bg-green-400", label: "Generating" },
  idle: { dot: "bg-amber-500", ping: null, label: "Idle" },
}

// Ping only while generating (ping = active); idle is a static dot.
export function StatusDot({ status, animate = true, className }) {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.idle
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