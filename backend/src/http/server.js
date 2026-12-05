// Creates the Bun.serve() HTTP server. Transport concerns only:
// host/port binding, 404 fallback, and a catch-all error handler so
// unexpected exceptions become clean 500s instead of killing the server.

import { errorResponse } from "./responses.js";

export function createServer({ routes, host, port, logger }) {
  return Bun.serve({
    hostname: host,
    port,
    routes,
    fetch: () => errorResponse("Not found", 404),
    error(err) {
      logger.error("Unhandled request error:", err);
      return errorResponse("Internal server error", 500);
    },
  });
}