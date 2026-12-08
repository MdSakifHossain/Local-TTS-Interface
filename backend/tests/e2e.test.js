// End-to-end flow with real modules wired together: HTTP server ->
// routes -> tts service -> process manager -> dummy llama-server.
// Only the llama-server binary itself is faked.

import { describe, test, expect, afterAll } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRoutes } from "../src/http/routes.js";
import { createServer } from "../src/http/server.js";
import { createModelRegistry } from "../src/models/registry.js";
import { createLogger } from "../src/logger.js";
import { createAudioLibrary } from "../src/audio/library.js";
import { createTtsService } from "../src/tts/service.js";
import { ProcessManager } from "../src/processes/process-manager.js";

const dummyScript = join(import.meta.dir, "fixtures", "dummy-server.js");
const logger = createLogger("test");

let nextPort = 19800;
const model = {
  id: "dummy-e2e",
  displayName: "Dummy E2E",
  modelPath: "/fake.gguf",
  port: nextPort++,
  args: [],
};

const registry = createModelRegistry([model]);
const processManager = new ProcessManager({
  registry,
  config: {},
  logger,
  logsDir: mkdtempSync(join(tmpdir(), "tts-logs-")),
  buildCommand: (m) => [process.execPath, dummyScript, "--port", String(m.port)],
  pollIntervalMs: 50,
  startupTimeoutMs: 3_000,
  shutdownGraceMs: 500,
});

const audioLibrary = createAudioLibrary({ dir: mkdtempSync(join(tmpdir(), "tts-audio-")) });
const ttsService = createTtsService({ registry, processManager, audioLibrary });

const server = createServer({
  routes: createRoutes({ registry, processManager, ttsService, audioLibrary }),
  host: "127.0.0.1",
  port: 0,
  logger,
});
const base = `http://127.0.0.1:${server.port}`;

afterAll(async () => {
  await processManager.stopAll();
  server.stop(true);
});

describe("end-to-end: start -> speak -> serve audio -> stop", () => {
  test("full flow works against a running dummy llama-server", async () => {
    // 1. Start the model process.
    const startRes = await fetch(`${base}/api/models/${model.id}/start`, { method: "POST" });
    expect(startRes.status).toBe(200);
    expect((await startRes.json()).process.state).toBe("running");

    // 2. Speak.
    const speakRes = await fetch(`${base}/api/models/${model.id}/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hello from the test" }),
    });
    expect(speakRes.status).toBe(201);
    const record = await speakRes.json();
    expect(record.title).toBe("hello from the test");

    // 3. The generated audio file is served back byte-identical.
    const fileRes = await fetch(`${base}${record.url}`);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get("content-type")).toBe("audio/wav");
    const body = await fileRes.text();
    expect(body).toContain("RIFFfake-wav-bytes-for-tests");

    // 4. Stop the model process.
    const stopRes = await fetch(`${base}/api/models/${model.id}/stop`, { method: "POST" });
    expect(stopRes.status).toBe(200);
    expect((await stopRes.json()).process.state).toBe("stopped");

    // 5. Speaking while stopped is rejected with 409.
    const rejected = await fetch(`${base}/api/models/${model.id}/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "again" }),
    });
    expect(rejected.status).toBe(409);
  }, 15_000);
});