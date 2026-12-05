// HTTP client for a running llama-server instance.
// Talks to the model's /tts endpoint (POST JSON -> raw audio bytes).
// The endpoint and request shape are documented in llama.cpp
// tools/server/README.md ("POST /tts").

import { ApiError } from "../errors.js";

/**
 * Request speech synthesis from the llama-server on `port`.
 * Returns { bytes: Uint8Array, contentType: string }.
 */
export async function synthesize({
  port,
  text,
  voice,
  lang,
  timeoutMs = 120_000,
  fetchImpl = globalThis.fetch,
}) {
  const body = { input: text };
  if (voice !== undefined) body.voice = voice;
  if (lang !== undefined) body.lang = lang;

  let res;
  try {
    res = await fetchImpl(`http://127.0.0.1:${port}/tts`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw new ApiError(
      `TTS request to the model on port ${port} failed: ${err.message}`,
      502
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    const suffix = detail ? `: ${detail.slice(0, 300)}` : "";
    throw new ApiError(`llama-server returned ${res.status}${suffix}`, 502);
  }

  const bytes = new Uint8Array(await res.arrayBuffer());
  const contentType = res.headers.get("content-type") ?? "audio/wav";
  return { bytes, contentType };
}