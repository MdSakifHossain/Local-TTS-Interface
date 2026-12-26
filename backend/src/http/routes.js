// Route table: maps HTTP endpoints to registry/service calls.
// No business logic lives here. Expected failures (ApiError) become
// JSON errors; unexpected errors are rethrown to Bun.serve's error
// handler, which logs them and returns a 500.
//
// Every path also gets an OPTIONS handler (CORS preflight) and every
// response carries CORS headers, so any browser UI can call this API.

import { json, errorResponse, fileResponse, bytesResponse, preflightResponse, CORS_HEADERS } from "./responses.js";
import { ApiError } from "../errors.js";
import { checkBinary, checkModel } from "../models/availability.js";
import { toMp3 } from "../audio/convert.js";

const VERSION = "0.3.0";

// Voice upload cap (settled in TODO.md step 3).
const VOICE_MAX_BYTES = 25 * 1024 * 1024;

// Browsers/clients send a few MIME aliases for the same two formats the
// voice library accepts; normalize them before handing off to the library.
const VOICE_CONTENT_TYPES = {
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/mpeg": "audio/mpeg",
  "audio/mp3": "audio/mpeg",
};

/** Wrap a handler: translate ApiError, rethrow the unexpected. */
function wrap(handler) {
  return async (req) => {
    try {
      return await handler(req);
    } catch (err) {
      if (err instanceof ApiError) return errorResponse(err.message, err.status);
      throw err;
    }
  };
}

/** Parse a JSON request body, with a clean 400 instead of a 500. */
async function parseJsonBody(req) {
  try {
    const body = await req.json();
    if (typeof body !== "object" || body === null || Array.isArray(body)) {
      throw new Error("expected a JSON object");
    }
    return body;
  } catch {
    throw new ApiError("Request body must be a JSON object", 400);
  }
}

/** Serializable view of a model. There is no process state anymore —
 * generations are one-shot (docs/decisions.md #1, #3). The spawn-relevant
 * fields (modelPath, mmprojPath, lang, args) are included so the UI can
 * preview the exact llama-tts command before generating. Availability
 * (available/missing/downloadCommand) is re-checked per request — no
 * caching (docs/decisions.md "Readiness checks" #4). */
function modelView(model) {
  const availability = checkModel(model);
  return {
    id: model.id,
    displayName: model.displayName,
    voices: model.voices,
    defaultVoice: model.defaultVoice,
    // Voice cloning capability (config field; default false for models
    // built outside validateConfig, e.g. in tests). The UI uses it to
    // show cloned voices / the upload flow only for capable models.
    voiceCloning: model.voiceCloning ?? false,
    modelPath: model.modelPath,
    mmprojPath: model.mmprojPath ?? null,
    lang: model.lang ?? null,
    args: model.args ?? [],
    available: availability.available,
    missing: availability.missing,
    downloadCommand: model.downloadCommand ?? null,
  };
}

export function createRoutes({ registry, runner, ttsService, audioLibrary, voiceLibrary, config }) {
  /** Resolve a :id param to a known model, or 404. */
  function requireModel(id) {
    const model = registry.list().find((m) => m.id === id);
    if (!model) throw new ApiError(`Unknown model id: ${id}`, 404);
    return model;
  }

  const definition = {
    "/api/health": {
      GET: () =>
        json({
          status: "ok",
          version: VERSION,
          uptimeSeconds: Math.round(process.uptime()),
          llamaTtsPath: config?.llamaTtsPath ?? null,
          // Readiness: does the llama-tts binary exist? Re-checked per
          // request (docs/decisions.md "Readiness checks" #4).
          llamaTts: config ? checkBinary(config) : null,
        }),
    },

    "/api/models": {
      GET: () =>
        json({
          models: registry.list().map((model) => modelView(model)),
        }),
    },

    "/api/models/:id": {
      GET: wrap((req) => json(modelView(requireModel(req.params.id)))),
    },

    "/api/models/:id/status": {
      GET: wrap((req) => {
        const model = requireModel(req.params.id);
        // One-shot world: a model is either generating right now
        // (`busy`) or not; `queue` is the depth of the global FIFO
        // pipeline (running + waiting requests, all models).
        return json({
          model: model.id,
          busy: runner.current() === model.id,
          queue: runner.pending(),
        });
      }),
    },

    "/api/models/:id/speak": {
      POST: wrap(async (req) => {
        const model = requireModel(req.params.id);
        const body = await parseJsonBody(req);

        const { text, voice, lang } = body;
        if (typeof text !== "string" || text.trim() === "") {
          throw new ApiError("Body field 'text' must be a non-empty string", 400);
        }
        if (voice !== undefined && typeof voice !== "string") {
          throw new ApiError("Body field 'voice' must be a string", 400);
        }
        if (lang !== undefined && typeof lang !== "string") {
          throw new ApiError("Body field 'lang' must be a string", 400);
        }

        const audio = await ttsService.speak(model, { text, voice, lang });
        return json(audio, 201);
      }),
    },

    "/api/audio": {
      GET: () => json({ audio: audioLibrary.list() }),
      DELETE: () => {
        audioLibrary.clear();
        return json({ ok: true });
      },
    },

    "/api/audio/:id": {
      GET: wrap(async (req) => {
        const record = audioLibrary.get(req.params.id);
        // ?format=mp3 converts on demand (nothing stored); no param →
        // WAV exactly as before.
        if (new URL(req.url).searchParams.get("format") === "mp3") {
          const bytes = await toMp3(audioLibrary.pathOf(record));
          const filename = record.filename.replace(/\.wav$/, ".mp3");
          return bytesResponse(bytes, "audio/mpeg", {
            "content-disposition": `attachment; filename="${filename}"`,
          });
        }
        return fileResponse(Bun.file(audioLibrary.pathOf(record)), record.contentType);
      }),
      DELETE: wrap((req) => {
        const record = audioLibrary.remove(req.params.id);
        return json({ deleted: record.id });
      }),
    },

    "/api/voices": {
      GET: () => json({ voices: voiceLibrary.list() }),
      POST: wrap(async (req) => {
        // Early rejection when the client declares an oversized body;
        // the file.size check below catches chunked uploads too.
        const declared = Number(req.headers.get("content-length"));
        if (Number.isFinite(declared) && declared > VOICE_MAX_BYTES) {
          throw new ApiError("Voice file exceeds the 25 MB limit", 413);
        }
        let form;
        try {
          form = await req.formData();
        } catch {
          throw new ApiError("Request body must be multipart/form-data", 400);
        }
        const name = form.get("name");
        const file = form.get("file");
        if (typeof name !== "string" || name.trim() === "") {
          throw new ApiError("Body field 'name' must be a non-empty string", 400);
        }
        if (!(file instanceof File)) {
          throw new ApiError("Body field 'file' must be a file", 400);
        }
        if (file.size > VOICE_MAX_BYTES) {
          throw new ApiError("Voice file exceeds the 25 MB limit", 413);
        }
        const contentType = VOICE_CONTENT_TYPES[file.type];
        if (!contentType) {
          throw new ApiError(`Unsupported voice file type: ${file.type || "unknown"}`, 400);
        }
        const record = voiceLibrary.add({
          name,
          bytes: new Uint8Array(await file.arrayBuffer()),
          contentType,
        });
        return json(record, 201);
      }),
    },

    "/api/voices/:id/file": {
      GET: wrap((req) => {
        const record = voiceLibrary.get(req.params.id);
        return fileResponse(Bun.file(voiceLibrary.pathOf(record)), record.contentType);
      }),
    },

    "/api/voices/:id": {
      // Rename — display name only; id and file on disk stay as-is.
      PATCH: wrap(async (req) => {
        const body = await parseJsonBody(req);
        const { name } = body;
        if (typeof name !== "string") {
          throw new ApiError("Body field 'name' must be a string", 400);
        }
        const record = voiceLibrary.rename(req.params.id, name);
        return json(record, 200);
      }),
      DELETE: wrap((req) => {
        const record = voiceLibrary.remove(req.params.id);
        return json({ deleted: record.id });
      }),
    },

    // Explicit 404 for anything under /api that isn't defined above.
    "/api/*": () => errorResponse("Not found", 404),
  };

  // Attach a CORS preflight handler to every path.
  const routes = {};
  for (const [path, methods] of Object.entries(definition)) {
    routes[path] = { OPTIONS: preflightResponse, ...methods };
  }
  return routes;
}

export { CORS_HEADERS };