// @ts-nocheck
// Readiness error delivery (docs/decisions.md "Readiness checks" #2–#3,
// "Toast notifications"): the missing-model error is an imperative dialog
// (showMissingModelDialog, via showContent() from lib/dialog-manager) —
// dialogs render outside a <p>, so the download command can use the
// CommandBlock (decisions.md "Toast notifications" #2 doesn't apply).
// The missing-binary error stays a persistent (timeout: 0), high-priority
// error toast replacing the old blocking alert()s; its description is
// inline-only JSX — Base UI renders it inside a <p> (see lib/notify.ts).

import { showContent } from "@/lib/dialog-manager"
import { notify } from "@/lib/notify"

// Where the user can build the llama-tts binary.
export const LLAMA_CPP_BUILD_URL =
  "https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md"

export function notifyMissingBinary() {
  notify(
    "error",
    <>
      Build llama.cpp so the binary exists at the configured path:{" "}
      <a
        href={LLAMA_CPP_BUILD_URL}
        target="_blank"
        rel="noreferrer"
        className="underline underline-offset-2 hover:text-foreground"
      >
        build docs
      </a>
    </>,
    { title: "llama-tts binary not found", timeout: 0, priority: "high" }
  )
}

// Imperative dialog for a model whose files are missing (TODO step 1 of
// the toast→dialog switch). Same content rules as the notifyMissingModel
// toast it replaces on selection: names the model, lists each missing
// path, shows the download command as a CommandBlock (copy button) via
// the `command` prop, and hints at the config paths.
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
          If the files live elsewhere, check the model paths in
          backend/config/models.json.
        </p>
      </div>
    ),
    command: model.downloadCommand,
  })
}

export function notifyMissingModel(model) {
  const name = model.displayName ?? model.id
  notify(
    "error",
    <>
      Not found at the configured path:
      {(model.missing ?? []).map((m) => (
        <span
          key={`${m.kind}:${m.path}`}
          className="block min-w-0 font-mono text-xs break-all"
        >
          {m.kind} file: {m.path}
        </span>
      ))}
      {model.downloadCommand && (
        <span className="block">
          Download it with:{" "}
          <code className="font-mono text-xs break-all">
            {model.downloadCommand}
          </code>
        </span>
      )}
      <span className="block">
        If the files live elsewhere, check the model paths in
        backend/config/models.json.
      </span>
    </>,
    { title: `Model "${name}" is not available`, timeout: 0, priority: "high" }
  )
}