// @ts-nocheck
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { BackendProvider } from "@/hooks/use-backend.tsx"
import { ChatProvider } from "@/hooks/use-chat.tsx"
import { Toaster } from "@/components/ui/toast"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <BackendProvider>
        <ChatProvider>
          <App />
        </ChatProvider>
      </BackendProvider>
      <Toaster />
    </ThemeProvider>
  </StrictMode>
)