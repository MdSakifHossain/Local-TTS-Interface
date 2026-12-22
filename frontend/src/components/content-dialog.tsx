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
// (any ReactNode); `command` renders a <CommandBlock /> (copy/download
// actions) — on its own when there are no children, alongside them when
// both are set. `title` is required — there is no sensible generic
// default. `pretty` (default true) is forwarded to <CommandBlock /> —
// false shows the command raw, unsplit.
export function ContentDialog({ open, onOpenChange, command, pretty, title, children }) {
  const isMobile = useIsMobile()
  const content =
    children || command ? (
      <>
        {children}
        {command && <CommandBlock command={command} pretty={pretty} />}
      </>
    ) : null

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