// @ts-nocheck
// Readiness error toasts (docs/decisions.md "Readiness checks" #2–#3,
// "Toast notifications"): persistent (timeout: 0), high-priority error
// toasts that replace the old blocking alert()s, so they must not
// auto-dismiss. Descriptions are inline-only JSX — Base UI renders them
// inside a <p> (see lib/notify.ts).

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