// Boots the real HTTP server on an ephemeral port with fake services
// and exercises the routes over HTTP. Audio endpoints use a real
// library rooted in a temp dir.

import { describe, test, expect, afterAll } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRoutes } from "../src/http/routes.js";
import { createServer } from "../src/http/server.js";
import { createModelRegistry } from "../src/models/registry.js";
import { createLogger } from "../src/logger.js";
import { createAudioLibrary } from "../src/audio/library.js";
import { STATE } from "../src/processes/process-manager.js";
import { ApiError } from "../src/errors.js";

let server;
afterAll(() => server?.stop(true));

const models = [
  { id: "kokoro", displayName: "Kokoro", modelPath: "/k.gguf", port: 9940, args: [] },
];

function startServer({ processStatuses = {}, startedModels = [], stoppedModels = [] } = {}) {
  const registry = createModelRegistry(models);
  const audioLibrary = createAudioLibrary({ dir: mkdtempSync(join(tmpdir(), "tts-audio-")) });

  const fakeProcessManager = {
    getStatus: (id) =>
      processStatuses[id] ?? { state: STATE.STOPPED, pid: null, exitCode: null },
    start: async (id) => {
      startedModels.push(id);
      return { state: STATE.RUNNING, pid: 1234 };
    },
    stop: async (id) => {
      stoppedModels.push(id);
      return { state: STATE.STOPPED, pid: null };
    },
  };

  const fakeTtsService = {
    speak: async (model, opts) => {
      if (opts.text === "NOTRUNNING") {
        throw new ApiError("Model kokoro is not running (state: stopped).", 409);
      }
      return audioLibrary.save({ modelId: model.id, bytes: new TextEncoder().encode("RIFFtest") });
    },
  };

  server = createServer({
    routes: createRoutes({ registry, processManager: fakeProcessManager, ttsService: fakeTtsService, audioLibrary }),
    host: "127.0.0.1",
    port: 0,
    logger: createLogger("test"),
  });
  return { base: `http://127.0.0.1:${server.port}`, audioLibrary };
}

describe("HTTP API: basic", () => {
  test("GET /api/health returns ok with uptime and version", async () => {
    const { base } = startServer();
    const res = await fetch(`${base}/api/health`);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.version).toBe("0.3.0");
  });

  test("GET /api/models lists models with process state", async () => {
    const { base } = startServer({ processStatuses: { kokoro: { state: STATE.RUNNING, pid: 42 } } });
    const body = await (await fetch(`${base}/api/models`)).json();
    expect(body.models[0]).toMatchObject({ id: "kokoro", process: { state: "running", pid: 42 } });
  });

  test("unknown routes return a JSON 404", async () => {
    const { base } = startServer();
    expect((await fetch(`${base}/api/nope`)).status).toBe(404);
    expect((await fetch(`${base}/anything`)).status).toBe(404);
  });
});

describe("HTTP API: model lifecycle", () => {
  test("GET /api/models/:id/status", async () => {
    const { base } = startServer({ processStatuses: { kokoro: { state: STATE.RUNNING, pid: 7 } } });
    const body = await (await fetch(`${base}/api/models/kokoro/status`)).json();
    expect(body.process).toMatchObject({ state: "running", pid: 7 });
  });

  test("POST start/stop delegate to the process manager", async () => {
    const started = [];
    const stopped = [];
    const { base } = startServer({ startedModels: started, stoppedModels: stopped });

    const startRes = await fetch(`${base}/api/models/kokoro/start`, { method: "POST" });
    expect(startRes.status).toBe(200);
    expect((await startRes.json()).process.state).toBe("running");
    expect(started).toEqual(["kokoro"]);

    const stopRes = await fetch(`${base}/api/models/kokoro/stop`, { method: "POST" });
    expect(stopRes.status).toBe(200);
    expect(stopped).toEqual(["kokoro"]);
  });

  test("POST start returns 409 when already running", async () => {
    const { base } = startServer({ processStatuses: { kokoro: { state: STATE.RUNNING, pid: 1 } } });
    const res = await fetch(`${base}/api/models/kokoro/start`, { method: "POST" });
    expect(res.status).toBe(409);
  });

  test("lifecycle endpoints return 404 for unknown models", async () => {
    const { base } = startServer();
    for (const [method, path] of [
      ["GET", "/api/models/nope/status"],
      ["POST", "/api/models/nope/start"],
      ["POST", "/api/models/nope/stop"],
      ["POST", "/api/models/nope/speak"],
    ]) {
      const res = await fetch(`${base}${path}`, { method });
      expect(res.status).toBe(404);
      expect((await res.json()).error).toMatch(/Unknown model id/);
    }
  });
});

describe("HTTP API: speak and audio", () => {
  test("POST /api/models/:id/speak stores audio and returns 201 with url", async () => {
    const { base } = startServer();
    const res = await fetch(`${base}/api/models/kokoro/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hello world" }),
    });
    expect(res.status).toBe(201);
    const record = await res.json();
    expect(record.modelId).toBe("kokoro");
    expect(record.url).toMatch(/^\/api\/audio\//);

    // The stored file is retrievable.
    const fileRes = await fetch(`${base}${record.url}`);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get("content-type")).toBe("audio/wav");
    expect(await fileRes.text()).toContain("RIFF");
  });

  test("speak returns 409 when the model is not running", async () => {
    const { base } = startServer();
    const res = await fetch(`${base}/api/models/kokoro/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "NOTRUNNING" }),
    });
    expect(res.status).toBe(409);
  });

  test("speak validates the request body", async () => {
    const { base } = startServer();
    const post = (body) =>
      fetch(`${base}/api/models/kokoro/speak`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
      });

    expect((await post(JSON.stringify({}))).status).toBe(400); // missing text
    expect((await post(JSON.stringify({ text: "" }))).status).toBe(400); // empty text
    expect((await post(JSON.stringify({ text: 42 }))).status).toBe(400); // wrong type
    expect((await post("not json")).status).toBe(400); // malformed
  });

  test("GET /api/audio lists and DELETE removes", async () => {
    const { base, audioLibrary } = startServer();
    const record = audioLibrary.save({ modelId: "kokoro", bytes: new Uint8Array([1, 2]) });

    const list = await (await fetch(`${base}/api/audio`)).json();
    expect(list.audio.map((r) => r.id)).toContain(record.id);

    const del = await fetch(`${base}/api/audio/${record.id}`, { method: "DELETE" });
    expect(del.status).toBe(200);
    expect((await fetch(`${base}/api/audio/${record.id}`)).status).toBe(404);
  });
});