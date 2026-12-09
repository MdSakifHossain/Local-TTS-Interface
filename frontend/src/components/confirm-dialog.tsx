// @ts-nocheck
import { Trash2 } from "lucide-react"
import { useIsMobile } from "@/hooks/use-mobile"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"

// Reusable confirmation: centered AlertDialog on desktop, bottom Drawer
// on mobile. Controlled — the caller decides when to close (usually after
// the async action in onConfirm succeeds). Defaults are destructive
// (trash icon, red confirm button); override via `icon` / `tone` for
// non-destructive confirmations.
export function ConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  confirming = false,
  title = "Are you sure?",
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  icon: Icon = Trash2,
  tone = "destructive",
}) {
  const iconClass =
    tone === "destructive"
      ? "bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive"
      : "bg-muted text-foreground"
  const confirmVariant = tone === "destructive" ? "destructive" : "default"
  const isMobile = useIsMobile()

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent>
          <DrawerHeader>
            <div
              className={`mx-auto mb-2 flex size-16 items-center justify-center rounded-full md:mx-0 ${iconClass}`}
            >
              <Icon className="size-8" />
            </div>
            <DrawerTitle>{title}</DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <DrawerFooter className="flex-row">
            <DrawerClose render={<Button variant="outline" className="flex-1" />}>
              {cancelLabel}
            </DrawerClose>
            <Button
              variant={confirmVariant}
              className="flex-1"
              disabled={confirming}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    )
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogMedia className={iconClass}>
            <Icon />
          </AlertDialogMedia>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline">{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant={confirmVariant}
            disabled={confirming}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}