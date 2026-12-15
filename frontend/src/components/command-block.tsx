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

// Build the same flat llama-tts argv string the backend spawns (see
// backend/src/models/llama-tts.js) for the current selection — used for the
// live command preview. Purely a preview: the real command is built
// server-side at generation time.
export function buildPreviewCommand({ llamaTtsPath, model, text, voice, lang }) {
  const argv = [
    llamaTtsPath || "llama-tts",
    "-m",
    model.modelPath,
    ...(model.mmprojPath ? ["-mm", model.mmprojPath] : []),
    "-p",
    text,
    ...(voice ? ["--tts-voice", voice] : []),
    ...(lang ? ["--tts-lang", lang] : []),
    ...(model.args ?? []),
    "--output",
    "<output.wav>",
  ];
  return argv.join(" ");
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
export function CommandBlock({ command }) {
  const [wrap, setWrap] = useState(false)
  const text = formatCommand(command)
  const lines = useHighlightedCode(text, "bash")

  return (
    <div className="dark">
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
