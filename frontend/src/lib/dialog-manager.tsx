// @ts-nocheck
// Imperative dialog manager: module-level single-slot external store,
// mirroring the toast setup (<Toaster /> mounted once + notify() callable
// from anywhere). At most one dialog is open at a time — a new call
// replaces the current one (queueing is YAGNI). The <DialogManager />
// component subscribes via useSyncExternalStore and renders the existing
// ContentDialog/ConfirmDialog with `open` forced true; it imports only
// react + those two components, so reuse elsewhere = copy this file + the
// dialog components (+ their ui/* deps, which any shadcn project has).
//
// Settled design: HANDOFF.md "In flight: imperative dialog manager" and
// docs/decisions.md "Imperative dialog manager".

// null | { kind: "content" | "confirm", props, resolve? }
let current = null
const listeners = new Set()

function emit() {
  for (const listener of listeners) listener()
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getSnapshot() {
  return current
}

// Close the current dialog: clear the slot, notify subscribers, and
// resolve a pending confirm's promise with false (dismissed) if present.
export function close() {
  if (!current) return
  const { resolve } = current
  current = null
  emit()
  if (resolve) resolve(false)
}

// Open (replace) the current dialog. A replaced entry's pending confirm
// resolves false (dismissed) so its caller's await can never hang.
function open(entry) {
  if (current && current.resolve) current.resolve(false)
  current = entry
  emit()
}

// Fire-and-forget content dialog. Mirrors ContentDialog's props minus the
// controlled `open`/`onOpenChange` (the manager forces those). Returns
// void — there is nothing to await.
export function showContent({ title, children, command }) {
  open({ kind: "content", props: { title, children, command } })
}

// Imperative confirmation. Resolves true on confirm, false on cancel /
// dismiss / replacement. Props mirror ConfirmDialog minus the controlled
// `open`/`onOpenChange`/`onConfirm` (the manager wires those); omitted
// props fall through to ConfirmDialog's defaults. Shadows `window.confirm`
// at import sites — intentional, like `toast`.
export function confirm({ title, description, confirmLabel, cancelLabel, icon, tone }) {
  return new Promise((resolve) => {
    open({
      kind: "confirm",
      props: { title, description, confirmLabel, cancelLabel, icon, tone },
      resolve,
    })
  })
}