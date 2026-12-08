// Business logic for speech generation: resolve and validate the voice,
// check the model is running, synthesize via its llama-server, store
// the audio in the library.

import { ApiError } from "../errors.js";
import { STATE } from "../processes/process-manager.js";
import { synthesize } from "./tts-client.js";

const TITLE_MAX_CHARS = 30;

/**
 * Derive a short title from the spoken text: join non-empty lines (trimmed,
 * space-separated) until at least TITLE_MAX_CHARS actual characters are
 * collected; then cap at TITLE_MAX_CHARS with an ellipsis when cut. If the
 * text runs out before 30 chars, the whole (short) title is kept.
 */
export function titleFromText(text) {
  const lines = String(text)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  let title = "";
  for (const line of lines) {
    title += (title ? " " : "") + line;
    if (title.length >= TITLE_MAX_CHARS) break;
  }
  return title.length > TITLE_MAX_CHARS
    ? `${title.slice(0, TITLE_MAX_CHARS).trimEnd()}\u2026`
    : title;
}

/**
 * Create the TTS service.
 * speak(model, { text, voice, lang }) -> audio library record.
 */
export function createTtsService({ processManager, audioLibrary, timeoutMs = 120_000, fetchImpl }) {
  return {
    async speak(model, { text, voice, lang } = {}) {
      // Resolve the voice: explicit request value, else the model default.
      const resolvedVoice = voice ?? model.defaultVoice ?? undefined;

      // If the model declares its voice list, reject unknown voices
      // early with a helpful message instead of an upstream 400.
      if (
        resolvedVoice !== undefined &&
        model.voices.length > 0 &&
        !model.voices.includes(resolvedVoice)
      ) {
        throw new ApiError(
          `Unknown voice '${resolvedVoice}' for model ${model.id}. Available voices: ${model.voices.join(", ")}`,
          400
        );
      }

      const status = processManager.getStatus(model.id);
      if (status.state !== STATE.RUNNING) {
        throw new ApiError(
          `Model ${model.id} is not running (state: ${status.state}). Start it first.`,
          409
        );
      }

      const { bytes, contentType } = await synthesize({
        port: model.port,
        text,
        voice: resolvedVoice,
        lang,
        timeoutMs,
        ...(fetchImpl ? { fetchImpl } : {}),
      });

      return audioLibrary.save({
        modelId: model.id,
        bytes,
        contentType,
        voice: resolvedVoice ?? null,
        title: titleFromText(text),
      });
    },
  };
}