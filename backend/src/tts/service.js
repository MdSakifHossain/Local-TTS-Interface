// Business logic for speech generation: resolve and validate the voice,
// generate via the one-shot runner (global FIFO queue, exactly one
// generation at a time), store the audio in the library.
//
// There is no "model running" state anymore — each request spawns
// llama-tts, synthesizes, and exits (docs/decisions.md #1, #3).

import { existsSync } from "node:fs";
import { ApiError } from "../errors.js";
import { checkBinary, checkModel } from "../models/availability.js";

/**
 * Derive a short title from the spoken text: join non-empty lines (trimmed,
 * space-separated) until at least `maxChars` actual characters are
 * collected; then cap at `maxChars` with an ellipsis when cut. If the
 * text runs out before maxChars, the whole (short) title is kept.
 */
export function titleFromText(text, maxChars = 30) {
  const lines = String(text)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  let title = "";
  for (const line of lines) {
    title += (title ? " " : "") + line;
    if (title.length >= maxChars) break;
  }
  return title.length > maxChars
    ? `${title.slice(0, maxChars).trimEnd()}\u2026`
    : title;
}

/**
 * Create the TTS service.
 * speak(model, { text, voice, lang }) -> audio library record.
 *
 * `runner` is the one-shot llama-tts runner (src/processes/runner.js);
 * it serializes generations globally and returns { bytes, contentType }.
 * `voiceLibrary` is optional; when given, a `voice` that matches a voice
 * library id selects cloned mode (--tts-speaker-file, --tts-voice omitted —
 * the two are mutually exclusive).
 * `config` is optional; when given, speak pre-flights the llama-tts binary
 * and the model's files before spawning and fails with a descriptive 503
 * instead of an opaque 502 (docs/decisions.md "Readiness checks" #5).
 */
export function createTtsService({ runner, audioLibrary, voiceLibrary = null, titleMaxChars = 30, config = null }) {
  return {
    async speak(model, { text, voice, lang } = {}) {
      // Resolve the voice: explicit request value, else the model default.
      const resolvedVoice = voice ?? model.defaultVoice ?? undefined;

      // Cloned voice? A voice value matching a voice-library id selects
      // cloned mode: the clip is passed as --tts-speaker-file and
      // --tts-voice is omitted (the engine exits 1 when both are given).
      let voiceRecord = null;
      if (voiceLibrary && resolvedVoice !== undefined) {
        try {
          voiceRecord = voiceLibrary.get(resolvedVoice);
        } catch {
          // Not a library id — handled as a plain voice name below.
        }
      }

      let speakerFile = null;
      if (voiceRecord) {
        if (!model.voiceCloning) {
          throw new ApiError(
            `Model '${model.id}' does not support voice cloning, but '${resolvedVoice}' is a cloned voice`,
            400
          );
        }
        speakerFile = voiceLibrary.pathOf(voiceRecord);
        if (!existsSync(speakerFile)) {
          throw new ApiError(
            `Voice clip file is missing for '${resolvedVoice}': ${speakerFile}`,
            400
          );
        }
      } else if (
        // If the model declares its voice list, reject unknown voices
        // early with a helpful message instead of a failed spawn.
        resolvedVoice !== undefined &&
        model.voices.length > 0 &&
        !model.voices.includes(resolvedVoice)
      ) {
        throw new ApiError(
          `Unknown voice '${resolvedVoice}' for model ${model.id}. Available voices: ${model.voices.join(", ")}`,
          400
        );
      }

      // Readiness pre-flight: check the binary and the model's files before
      // spawning, so a missing install/file yields a descriptive error
      // instead of an opaque 502. Re-checked per request — no caching.
      if (config) {
        const binary = checkBinary(config);
        if (!binary.exists) {
          throw new ApiError(
            `llama-tts binary not found at ${binary.path}. Install or build llama.cpp so the binary exists at that path.`,
            503
          );
        }
        const { missing } = checkModel(model);
        if (missing.length > 0) {
          const details = missing.map((m) => `${m.kind} file not found at ${m.path}`);
          let message = `Model '${model.id}' is not ready: ${details.join("; ")}.`;
          if (model.downloadCommand) {
            message += ` Download it with: ${model.downloadCommand}`;
          }
          message += ` If the files live elsewhere, check the model paths in the config.`;
          throw new ApiError(message, 503);
        }
      }

      // Language: explicit request value, else the model's configured
      // `lang` (only chatterbox needs `--tts-lang en`, per config).
      const resolvedLang = lang ?? model.lang ?? undefined;

      const { bytes, contentType, command } = await runner.run({
        model,
        text,
        // Cloned mode omits --tts-voice entirely; the library id is
        // still what the record stores as `voice`.
        voice: voiceRecord ? undefined : resolvedVoice,
        lang: resolvedLang,
        speakerFile,
      });

      return audioLibrary.save({
        modelId: model.id,
        bytes,
        contentType,
        voice: resolvedVoice ?? null,
        title: titleFromText(text, titleMaxChars),
        text,
        command: command ?? null,
      });
    },
  };
}