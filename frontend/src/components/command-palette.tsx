// @ts-nocheck
import * as React from "react"
import { MicIcon, Trash2Icon } from "lucide-react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { useChat } from "@/hooks/use-chat"
import { useVoices } from "@/hooks/use-voices"
import { clearChat } from "@/lib/clear-chat"

// Global command palette — opens anywhere with ⌘K / Ctrl+K (toggles).
// "Clear Chat" shares the header button's flow (clearChat helper) and is
// hidden when the chat is empty (same gating as the header button);
// "Manage Voices" opens the dialog rendered by VoicesProvider via its
// setOpen. Mounted once in App.tsx.
export function CommandPalette() {
  const [open, setOpen] = React.useState(false)
  const { count, refresh } = useChat()
  const { setOpen: setVoicesOpen } = useVoices()

  React.useEffect(() => {
    function onKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((v) => !v)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <Command>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Actions">
            {count > 0 && (
              <CommandItem
                onSelect={() => {
                  setOpen(false)
                  clearChat(refresh)
                }}
              >
                <Trash2Icon />
                <span>Clear Chat</span>
              </CommandItem>
            )}
            <CommandItem
              onSelect={() => {
                setOpen(false)
                setVoicesOpen(true)
              }}
            >
              <MicIcon />
              <span>Manage Voices</span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
