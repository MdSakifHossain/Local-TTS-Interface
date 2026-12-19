// createServer must not die with EADDRINUSE: when the requested port is
// taken, it walks forward to the next free port (and logs a warning).

import { describe, test, expect } from "bun:test";
import { createServer } from "../src/http/server.js";

describe("createServer port fallback", () => {
  test("binds to the next free port when the requested one is taken", () => {
    const blocker = Bun.serve({
      hostname: "127.0.0.1",
      port: 0,
      fetch: () => new Response(),
    });
    const warnings = [];
    const logger = { warn: (m) => warnings.push(m), error: () => {} };
    try {
      const server = createServer({ routes: {}, host: "127.0.0.1", port: blocker.port, logger });
      try {
        expect(server.port).toBe(blocker.port + 1);
        expect(warnings.join("\n")).toContain(`Port ${blocker.port} is in use`);
      } finally {
        server.stop(true);
      }
    } finally {
      blocker.stop(true);
    }
  });
});