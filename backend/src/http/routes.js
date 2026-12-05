// Route table: maps HTTP endpoints to registry/service calls.
// No business logic lives here. Expected failures (ApiError) become
// JSON errors; unexpected errors are rethrown to Bun.serve's error
// handler, which logs them and returns a 500.

import { json, errorResponse } from "./responses.js";
import { ApiError } from "../errors.js";
import { STATE } from "../processes/process-manager.js";

const VERSION = "0.2.0";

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

export function createRoutes({ registry, processManager, ttsService, audioLibrary }) {
  /** Resolve a :id param to a known model, or 404. */
  function requireModel(id) {
    if (!registry.has(id)) throw new ApiError(`Unknown model id: ${id}`, 404);
    return id;
  }

  return {
    "/api/health": {
      GET: () =>
        json({
          status: "ok",
          version: VERSION,
          uptimeSeconds: Math.round(process.uptime()),
        }),
    },

    "/api/models": {
      GET: () =>
        json({
          models: registry.list().map((model) => ({
            id: model.id,
            displayName: model.displayName,
            port: model.port,
            process: processManager.getStatus(model.id),
          })),
        }),
    },

    "/api/models/:id/status": {
      GET: wrap((req) => {
        const id = requireModel(req.params.id);
        return json({ model: id, process: processManager.getStatus(id) });
      }),
    },

    "/api/models/:id/start": {
      POST: wrap(async (req) => {
        const id = requireModel(req.params.id);
        const current = processManager.getStatus(id);
        if (current.state === STATE.RUNNING || current.state === STATE.STARTING) {
          throw new ApiError(`Model ${id} is already ${current.state}`, 409);
        }
        // Blocking on purpose: model load can take a while, and the
        // caller gets the final state in one response.
        const process = await processManager.start(id);
        return json({ model: id, process });
      }),
    },

    "/api/models/:id/stop": {
      POST: wrap(async (req) => {
        const id = requireModel(req.params.id);
        const process = await processManager.stop(id);
        return json({ model: id, process });
      }),
    },

    "/api/models/:id/speak": {
      POST: wrap(async (req) => {
        const id = requireModel(req.params.id);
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

        const audio = await ttsService.speak(id, { text, voice, lang });
        return json(audio, 201);
      }),
    },

    "/api/audio": {
      GET: () => json({ audio: audioLibrary.list() }),
    },

    "/api/audio/:id": {
      GET: wrap((req) => {
        const record = audioLibrary.get(req.params.id);
        return new Response(Bun.file(audioLibrary.pathOf(record)), {
          headers: { "content-type": record.contentType },
        });
      }),
      DELETE: wrap((req) => {
        const record = audioLibrary.remove(req.params.id);
        return json({ deleted: record.id });
      }),
    },

    // Explicit 404 for anything under /api that isn't defined above.
    "/api/*": () => errorResponse("Not found", 404),
  };
}