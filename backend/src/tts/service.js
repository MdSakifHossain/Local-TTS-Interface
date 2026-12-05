// Business logic for speech generation: check the model is running,
// synthesize via its llama-server, store the audio in the library.

import { ApiError } from "../errors.js";
import { STATE } from "../processes/process-manager.js";
import { synthesize } from "./tts-client.js";

/**
 * Create the TTS service.
 * speak(modelId, { text, voice, lang }) -> audio library record.
 */
export function createTtsService({ registry, processManager, audioLibrary, timeoutMs = 120_000, fetchImpl }) {
  return {
    async speak(modelId, { text, voice, lang } = {}) {
      let model;
      try {
        model = registry.get(modelId);
      } catch {
        throw new ApiError(`Unknown model id: ${modelId}`, 404);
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
        voice,
        lang,
        timeoutMs,
        ...(fetchImpl ? { fetchImpl } : {}),
      });

      return audioLibrary.save({ modelId: model.id, bytes, contentType });
    },
  };
}