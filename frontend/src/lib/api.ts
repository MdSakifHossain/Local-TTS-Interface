// @ts-nocheck
// Plain-JS client for the backend API (dev server proxies /api -> :3100).
// Errors are thrown as Error with .status set from the HTTP response.
//
// The backend payload shapes are documented as JSDoc typedefs below
// (pure JS — no TS syntax; editors surface them on hover/quick info).

/**
 * One model from `GET /api/models` — the backend's "model view": config
 * fields plus per-request readiness (docs/decisions.md "Readiness
 * checks"; see backend/README.md "API").
 *
 * @typedef {Object} Model
 * @property {string} id Unique id, used in API paths.
 * @property {string} displayName Name shown in the UI.
 * @property {string[]} voices Declared voices; empty for single-built-in-voice models.
 * @property {string|null} defaultVoice Voice used when a request omits `voice`.
 * @property {string} modelPath Configured model file path (spawned as `-m`).
 * @property {string|null} mmprojPath Configured mmproj file path (spawned as `-mm`), or null.
 * @property {string|null} lang `--tts-lang` value, or null (only chatterbox needs "en").
 * @property {string[]} args Extra per-model spawn flags (argv-only).
 * @property {boolean} available True when all of the model's files exist and are non-empty.
 * @property {{kind: "model" | "mmproj", path: string}[]} missing Missing/empty files (model first, then mmproj).
 * @property {string|null} downloadCommand Copy-pasteable command that fetches the model's files (display-only).
 * @property {boolean} voiceCloning True when the model accepts cloned voices (voice-library ids as `voice`).
 */

/**
 * Busy/queue status for one model from `GET /api/models/:id/status`.
 *
 * @typedef {Object} ModelStatus
 * @property {string} model The model id this status is about.
 * @property {boolean} busy True while this model is generating right now.
 * @property {number} queue Depth of the global FIFO pipeline (running + waiting, all models).
 */

/**
 * One audio library record from `GET /api/audio` — also what
 * `POST .../speak` returns (201). One record is one chat turn.
 *
 * @typedef {Object} AudioRecord
 * @property {string} id Unique record id.
 * @property {string} modelId Id of the model that generated it.
 * @property {string|null} voice Voice spoken with, or null.
 * @property {string|null} title Short title derived from the spoken text (older records: null).
 * @property {string|null} text Full spoken text (older records: null — render audio-only).
 * @property {string} filename File name on disk.
 * @property {number} bytes File size in bytes.
 * @property {string} contentType Always "audio/wav" in the library.
 * @property {string} createdAt ISO timestamp.
 * @property {string} url Stream path for the WAV (`?format=mp3` converts on demand).
 * @property {string|null} command Spawned `llama-tts` argv joined (older records: null).
 */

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

/** @returns {Promise<Model[]>} Every configured model. */
export function listModels() {
  return request("/api/models").then((body) => body.models)
}

/** @returns {Promise<Model>} One model. */
export function getModel(id) {
  return request(`/api/models/${id}`)
}

/**
 * One-shot world: `{ model, busy, queue }` — is this model generating right
 * now, and how deep is the global FIFO pipeline (all models).
 * @returns {Promise<ModelStatus>}
 */
export function getModelStatus(id) {
  return request(`/api/models/${id}/status`)
}

/**
 * One voice-library record from `GET /api/voices` — an uploaded clip for
 * voice cloning. Passing its `id` as the speak `voice` clones it.
 *
 * @typedef {Object} Voice
 * @property {string} id Unique record id (sent as `voice` when speaking).
 * @property {string} name Display name (unique across the library).
 * @property {string} filename File name on disk.
 * @property {number} bytes File size in bytes.
 * @property {string} contentType "audio/wav" or "audio/mpeg".
 * @property {string} createdAt ISO timestamp.
 * @property {string} url Stream path for the clip file.
 */

/**
 * The voice library — uploaded cloning clips, newest first. Works for
 * every model; only `voiceCloning` models can consume the ids.
 *
 * @returns {Promise<Voice[]>}
 */
export function listVoices() {
  return request("/api/voices").then((body) => body.voices)
}

/**
 * Upload a cloning clip. `file` is a File from an <input type="file">;
 * the browser builds the multipart body (never set content-type by hand —
 * fetch adds the boundary). Rejects with `Error(message)` on 400/409/413
 * (bad input, duplicate name, over the 25 MB cap).
 *
 * @returns {Promise<Voice>} The stored record (201).
 */
export function uploadVoice({ name, file }) {
  const form = new FormData()
  form.append("name", name)
  form.append("file", file)
  return request("/api/voices", { method: "POST", body: form })
}

/**
 * Rename a voice in the library — display name only; the id and the file
 * on disk stay as-is. Rejects with `Error(message)` on 400 (empty name),
 * 404 (unknown id), 409 (duplicate name).
 *
 * @returns {Promise<Voice>} The updated record.
 */
export function renameVoice(id, name) {
  return request(`/api/voices/${id}`, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ name }),
  })
}

/**
 * Delete a cloning clip from the library. Rejects with `Error(message)`
 * on 404 (unknown id).
 *
 * @returns {Promise<void>}
 */
export function deleteVoice(id) {
  return request(`/api/voices/${id}`, { method: "DELETE" })
}

/** @returns {Promise<AudioRecord>} The stored record for the generated audio (201). */
export function speakModel(id, { text, voice }) {
  return request(`/api/models/${id}/speak`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text, voice }),
  })
}

/** @returns {Promise<AudioRecord[]>} The audio library, newest first. */
export function listAudio() {
  return request("/api/audio").then((body) => body.audio)
}

export function deleteAudio(id) {
  return request(`/api/audio/${id}`, { method: "DELETE" })
}

export function clearAudio() {
  return request("/api/audio", { method: "DELETE" })
}