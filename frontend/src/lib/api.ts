// @ts-nocheck
// Plain-JS client for the backend API (dev server proxies /api -> :3100).
// Errors are thrown as Error with .status set from the HTTP response.

async function request(path, options) {
  const res = await fetch(path, options)
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const message = (body && body.error) || `Request failed (${res.status})`
    const err = new Error(message)
    err.status = res.status
    throw err
  }
  return body
}

export function getHealth() {
  return request("/api/health")
}

export function listModels() {
  return request("/api/models").then((body) => body.models)
}

export function getModel(id) {
  return request(`/api/models/${id}`)
}

// One-shot world: `{ model, busy, queue }` — is this model generating right
// now, and how deep is the global FIFO pipeline (all models).
export function getModelStatus(id) {
  return request(`/api/models/${id}/status`)
}

export function speakModel(id, { text, voice }) {
  return request(`/api/models/${id}/speak`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, voice }),
  })
}

export function listAudio() {
  return request("/api/audio").then((body) => body.audio)
}

export function deleteAudio(id) {
  return request(`/api/audio/${id}`, { method: "DELETE" })
}

export function clearAudio() {
  return request("/api/audio", { method: "DELETE" })
}