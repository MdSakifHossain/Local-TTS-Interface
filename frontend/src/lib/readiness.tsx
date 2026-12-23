// @ts-nocheck
// Readiness error delivery (docs/decisions.md "Readiness checks" #2–#3,
// "Toast notifications"): both missing-binary and missing-model errors are
// imperative dialogs (via showContent() from lib/dialog-manager) — they
// replace the old blocking alert()s. Dialogs render outside a <p>, so the
// model dialog can use the CommandBlock (decisions.md "Toast
// notifications" #2 doesn't apply).

import { showContent } from "@/lib/dialog-manager"

// Where the user can build the llama.cpp binary.
export const LLAMA_CPP_BUILD_URL =
  "https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"

// Imperative dialog for a missing llama-tts binary — used on the SpeakComposer
// 503 re-check. Names the configured path and links to the llama.cpp
// build docs (no build-command generation — decisions.md "Readiness
// checks" #2).
export function showMissingBinaryDialog(binaryPath) {
  showContent({
    title: "llama-tts binary not found",
    children: (
      <div className="flex min-w-0 flex-col gap-3">
        <p>Not found at the configured path:</p>
        <p className="min-w-0 font-mono text-xs break-all">{binaryPath}</p>
        <p>
          Build llama.cpp so the binary exists at that path:{" "}
          <a
            href={LLAMA_CPP_BUILD_URL}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            build docs
          </a>
          . If the binary lives elsewhere, check llamaTtsPath in{" "}
          <span className="font-mono">backend/config/models.json</span>
        </p>
      </div>
    ),
  })
}

// Imperative dialog for a model whose files are missing — used both on
// selection (App) and on the SpeakComposer 503 re-check. Names the model,
// lists each missing path, shows the download command as a CommandBlock
// (copy button) via the `command` prop, and hints at the config paths.
export function showMissingModelDialog(model) {
  const name = model.displayName ?? model.id
  showContent({
    title: `Model "${name}" is not available`,
    children: (
      <div className="flex min-w-0 flex-col gap-3">
        <p>Not found at the configured path:</p>
        {(model.missing ?? []).map((m) => (
          <p
            key={`${m.kind}:${m.path}`}
            className="min-w-0 font-mono text-xs break-all"
          >
            {m.kind} file: {m.path}
          </p>
        ))}
        <p>
          If the files live elsewhere, check the model paths in{" "}
          <span className="font-mono">backend/config/models.json</span>
        </p>
      </div>
    ),
    command: model.downloadCommand,
    // Keep the download command on one line — it's short and pretty-
    // printing would split it unnecessarily.
    pretty: false,
  })
}