// Creates the Bun.serve() HTTP server. Transport concerns only:
// host/port binding, 404 fallback, and a catch-all error handler so
// unexpected exceptions become clean 500s instead of killing the server.
//
// If the configured port is already taken (e.g. a stale backend still
// holding it), instead of crashing with EADDRINUSE we walk forward one
// port at a time (port, port+1, ... up to MAX_PORT_ATTEMPTS ports) and
// bind the first free one. The port actually bound is what gets logged
// in index.js — that's the one to point clients at.

import { errorResponse } from "./responses.js";

const MAX_PORT_ATTEMPTS = 10;

export function createServer({ routes, host, port, logger }) {
  let lastError;
  for (let attempt = 0; attempt < MAX_PORT_ATTEMPTS; attempt++) {
    const candidate = port + attempt;
    try {
      const server = Bun.serve({
        hostname: host,
        port: candidate,
        routes,
        fetch: () => errorResponse("Not found", 404),
        error(err) {
          logger.error("Unhandled request error:", err);
          return errorResponse("Internal server error", 500);
        },
      });
      if (attempt > 0) {
        logger.warn(
          `Port ${port} is in use; bound to ${candidate} instead (tried ${MAX_PORT_ATTEMPTS} ports total)`
        );
      }
      return server;
    } catch (err) {
      if (err?.code !== "EADDRINUSE") throw err;
      lastError = err;
    }
  }
  throw lastError;
}