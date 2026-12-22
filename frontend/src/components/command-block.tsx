// @ts-nocheck
import { DownloadIcon, TerminalIcon, WrapTextIcon } from "lucide-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from "@/components/ui/code-block"
import { useHighlightedCode } from "@/hooks/use-highlighted-code"

// Pretty-print the flat command string the backend stores: binary on line 1,
// one flag+value per line (2-space indent), `\` continuations — like a
// readable shell trace. Used only when `pretty` is true (the default).
// shortcut: a spoken-text token starting with "-"
// gets its own line; display-only, never executed.
function formatCommand(command) {
  const lines = []
  for (const token of command.trim().split(/\s+/)) {
    if (token.startsWith("-") && lines.length > 0) lines.push(`  ${token}`)
    else if (lines.length === 0) lines.push(token)
    else lines[lines.length - 1] += ` ${token}`
  }
  return lines
    .map((line, i) => (i < lines.length - 1 ? `${line} \\` : line))
    .join("\n")
}

function download(value, filename) {
  const url = URL.createObjectURL(new Blob([value], { type: "text/plain" }))
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// Read-only view of the llama-tts command that produced an audio record,
// styled like the shadcn code-block demo: title + wrap/download/copy
// actions, numbered, syntax-highlighted lines (bash). Always dark — the
// local `.dark` wrapper pins the dark tokens regardless of app theme.
// `pretty` (default true) pretty-prints via `formatCommand`; false shows
// the raw command as-is on a single line.
export function CommandBlock({ command, pretty = true }) {
  const [wrap, setWrap] = useState(false)
  const text = pretty ? formatCommand(command) : command.trim()
  const lines = useHighlightedCode(text, "bash")

  return (
    // min-w-0: the dialog is a grid, and without it this item's min-content
    // width (the min-w-max code lines) stretches the track past the dialog.
    <div className="dark min-w-0 max-w-full">
      <CodeBlock>
        <CodeBlockHeader>
          <CodeBlockTitle>
            <TerminalIcon />
            Terminal
          </CodeBlockTitle>
          <CodeBlockActions>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Wrap lines"
              aria-pressed={wrap}
              className="aria-pressed:text-foreground"
              onClick={() => setWrap(!wrap)}
            >
              <WrapTextIcon />
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label="Download"
              onClick={() => download(text, "command.sh")}
            >
              <DownloadIcon />
            </Button>
            <CodeBlockCopyButton size="icon-lg" value={text} />
          </CodeBlockActions>
        </CodeBlockHeader>
        <CodeBlockContent wrap={wrap} lineNumbers>
          {lines.map((line, index) => (
            <CodeBlockLine key={index}>{line}</CodeBlockLine>
          ))}
        </CodeBlockContent>
      </CodeBlock>
    </div>
  )
}
