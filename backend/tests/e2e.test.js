// End-to-end flow with real modules wired together: HTTP server ->
// routes -> tts service -> one-shot runner -> dummy llama-tts binary.
// Only the llama-tts binary itself is faked.
//
// The legacy start/stop lifecycle is gone from this flow (TODO.md A4/A5):
// speaking works without any "model running" state — the runner spawns
// llama-tts per request.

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
import { createRunner } from "../src/processes/runner.js";

const dummyScript = join(import.meta.dir, "fixtures", "dummy-llama-tts.js");
const logger = createLogger("test");

const model = {
  id: "dummy-e2e",
  displayName: "Dummy E2E",
  modelPath: "/fake.gguf",
  mmprojPath: null,
  lang: null,
  args: [],
  voices: ["af_heart"],
  defaultVoice: null,
};

const registry = createModelRegistry([model]);
const audioLibrary = createAudioLibrary({ dir: mkdtempSync(join(tmpdir(), "tts-audio-")) });
const runner = createRunner({
  config: { llamaTtsPath: dummyScript },
  tmpDir: mkdtempSync(join(tmpdir(), "tts-e2e-")),
  timeoutMs: 5_000,
  shutdownGraceMs: 500,
});
const ttsService = createTtsService({ runner, audioLibrary });

const server = createServer({
  routes: createRoutes({ registry, runner, ttsService, audioLibrary }),
  host: "127.0.0.1",
  port: 0,
  logger,
});
const base = `http://127.0.0.1:${server.port}`;

afterAll(() => server.stop(true));

describe("end-to-end: speak -> serve audio (one-shot llama-tts)", () => {
  test("speak generates audio, stores it, and serves it byte-identical", async () => {
    const speakRes = await fetch(`${base}/api/models/${model.id}/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hello from the test" }),
    });
    expect(speakRes.status).toBe(201);
    const record = await speakRes.json();
    expect(record.title).toBe("hello from the test");
    expect(record.text).toBe("hello from the test");
    expect(audioLibrary.get(record.id).text).toBe("hello from the test");

    const fileRes = await fetch(`${base}${record.url}`);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get("content-type")).toBe("audio/wav");
    expect(await fileRes.text()).toContain("RIFFfake-wav-bytes-for-tests");
  }, 15_000);

  test("a failing generation surfaces as a 502", async () => {
    const res = await fetch(`${base}/api/models/${model.id}/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "FAIL" }),
    });
    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/exited with code 1/);
  }, 15_000);

  test("speak rejects an unknown voice with a 400", async () => {
    const res = await fetch(`${base}/api/models/${model.id}/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hi", voice: "nope" }),
    });
    expect(res.status).toBe(400);
  });

  test("model views report availability even when files are missing", async () => {
    // The dummy model points at a nonexistent file — availability is
    // reported per request, and speak still works (readiness is advisory).
    const body = await (await fetch(`${base}/api/models`)).json();
    expect(body.models[0]).toMatchObject({
      id: model.id,
      available: false,
      missing: [{ kind: "model", path: "/fake.gguf" }],
      downloadCommand: null,
    });
  });
});