// @ts-nocheck
import { useIsMobile } from "@/hooks/use-mobile"
import { CommandBlock } from "@/components/command-block"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"

// Reusable responsive content dialog: centered Dialog on desktop, bottom
// Drawer on mobile. Mirrors ConfirmDialog's responsive pattern (no shared
// abstraction — they sit on different primitives). The body is `children`
// (any ReactNode); with no children it falls back to rendering
// <CommandBlock /> when a `command` is set, so callers can mount it
// unconditionally. `title` is required — there is no sensible generic
// default.
export function ContentDialog({ open, onOpenChange, command, title, children }) {
  const isMobile = useIsMobile()
  const content = children ?? (command ? <CommandBlock command={command} /> : null)

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="min-w-0">
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          {/* min-w-0 so the code block's min-content width can't stretch
            the drawer past the viewport. */}
          {content && <div className="min-w-0 p-4">{content}</div>}
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {content}
      </DialogContent>
    </Dialog>
  )
}

export default ContentDialog