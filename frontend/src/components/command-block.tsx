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
  CodeBlockTitle,
} from "@/components/ui/code-block"

// Pretty-print the flat command string the backend stores: binary on line 1,
// one flag+value per line (2-space indent), `\` continuations — like a
// readable shell trace. shortcut: a spoken-text token starting with "-"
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
// actions, numbered lines, no syntax highlighting.
export function CommandBlock({ command }) {
  const [wrap, setWrap] = useState(false)
  const lines = formatCommand(command)

  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>
          <TerminalIcon />
          command.sh
        </CodeBlockTitle>
        <CodeBlockActions>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Wrap lines"
            aria-pressed={wrap}
            className="aria-pressed:text-foreground"
            onClick={() => setWrap(!wrap)}
          >
            <WrapTextIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Download"
            onClick={() => download(lines, "command.sh")}
          >
            <DownloadIcon />
          </Button>
          <CodeBlockCopyButton value={lines} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent wrap={wrap} lineNumbers>
        {lines}
      </CodeBlockContent>
    </CodeBlock>
  )
}