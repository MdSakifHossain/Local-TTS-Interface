// @ts-nocheck
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ErrorBoundary } from "@/components/error-boundary.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { BackendProvider } from "@/hooks/use-backend.tsx"
import { ChatProvider } from "@/hooks/use-chat.tsx"
import { ComposerProvider } from "@/hooks/use-composer.tsx"
import { VoicesProvider } from "@/hooks/use-voices.tsx"
import { Toaster } from "@/components/ui/toast"
import { DialogManager } from "@/lib/dialog-manager"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      {/* Outer boundary: a render error anywhere in the shell (providers,
        header, InputBox) shows the fallback instead of blanking the page.
        The inner boundary around ChatThread in App.tsx handles the likelier
        chat-only crash more gracefully. */}
      <ErrorBoundary>
        {/* VoicesProvider fetches the (global) cloned-voice library once
          on mount — independent of the selected model — and renders
          ManageVoicesDialog once, so Manage Voices opens from anywhere.
          It no longer needs BackendProvider, so it sits outside it. */}
        <VoicesProvider>
          <BackendProvider>
            <ChatProvider>
              <ComposerProvider>
                <App />
              </ComposerProvider>
            </ChatProvider>
          </BackendProvider>
        </VoicesProvider>
      </ErrorBoundary>
      <Toaster />
      {/* Imperative dialog manager: showContent()/confirm() callable from
        anywhere; renders nothing until one of them opens a dialog. */}
      <DialogManager />
    </ThemeProvider>
  </StrictMode>
)