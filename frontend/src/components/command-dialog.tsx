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

// Reusable read-only command viewer: centered Dialog on desktop, bottom
// Drawer on mobile. Mirrors ConfirmDialog's responsive pattern (no shared
// abstraction — they sit on different primitives). Renders the
// <CommandBlock /> only when a command is set, so callers can mount it
// unconditionally.
export function CommandDialog({ open, onOpenChange, command, title = "Command" }) {
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent className="min-w-0">
          <DrawerHeader>
            <DrawerTitle>{title}</DrawerTitle>
          </DrawerHeader>
          {/* min-w-0 so the code block's min-content width can't stretch
            the drawer past the viewport. */}
          {command && (
            <div className="min-w-0 p-4">
              <CommandBlock command={command} />
            </div>
          )}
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
        {command && <CommandBlock command={command} />}
      </DialogContent>
    </Dialog>
  )
}

export default CommandDialog