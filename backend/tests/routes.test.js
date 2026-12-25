// Boots the real HTTP server on an ephemeral port with fake services
// and exercises the routes over HTTP. Audio endpoints use a real
// library rooted in a temp dir.

import { describe, test, expect, afterAll } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRoutes } from "../src/http/routes.js";
import { createServer } from "../src/http/server.js";
import { createModelRegistry } from "../src/models/registry.js";
import { createTtsService } from "../src/tts/service.js";
import { createLogger } from "../src/logger.js";
import { createAudioLibrary } from "../src/audio/library.js";

let server;
afterAll(() => server?.stop(true));

const models = [
  { id: "kokoro", displayName: "Kokoro", modelPath: "/k.gguf", args: [] },
];

// `current` = model id being generated right now (or null);
// `pending` = requests in the global FIFO pipeline.
// `config` / `modelList` = optional overrides for the readiness checks.
function startServer({ current = null, pending = 0, config = null, modelList = models, ttsService = null } = {}) {
  const registry = createModelRegistry(modelList);
  const audioLibrary = createAudioLibrary({ dir: mkdtempSync(join(tmpdir(), "tts-audio-")) });

  const fakeRunner = {
    pending: () => pending,
    current: () => current,
  };

  const fakeTtsService = ttsService ?? {
    speak: async (model, opts) => {
      return audioLibrary.save({
        modelId: model.id,
        bytes: new TextEncoder().encode("RIFFtest"),
        text: opts.text ?? null,
      });
    },
  };

  server = createServer({
    routes: createRoutes({
      registry,
      runner: fakeRunner,
      ttsService: fakeTtsService,
      audioLibrary,
      config,
    }),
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

  test("GET /api/models lists models without process state", async () => {
    const { base } = startServer();
    const body = await (await fetch(`${base}/api/models`)).json();
    expect(body.models[0]).toMatchObject({ id: "kokoro", displayName: "Kokoro" });
    expect(body.models[0].process).toBeUndefined();
    expect(body.models[0].port).toBeUndefined();
  });

  test("unknown routes return a JSON 404", async () => {
    const { base } = startServer();
    expect((await fetch(`${base}/api/nope`)).status).toBe(404);
    expect((await fetch(`${base}/anything`)).status).toBe(404);
  });

  test("GET /api/models exposes voiceCloning (defaults false)", async () => {
    const { base } = startServer();
    const body = await (await fetch(`${base}/api/models`)).json();
    // Fixture models are built without voiceCloning → the view defaults it.
    expect(body.models[0].voiceCloning).toBe(false);

    const { base: base2 } = startServer({
      modelList: [
        { id: "clone", displayName: "Clone", modelPath: "/c.gguf", args: [], voiceCloning: true },
        { id: "plain", displayName: "Plain", modelPath: "/p.gguf", args: [] },
      ],
    });
    const body2 = await (await fetch(`${base2}/api/models`)).json();
    expect(body2.models[0].voiceCloning).toBe(true);
    expect(body2.models[1].voiceCloning).toBe(false);
  });
});

describe("HTTP API: model status (one-shot queue)", () => {
  test("GET /api/models/:id/status reports busy/queue from the runner", async () => {
    const { base } = startServer({ current: "kokoro", pending: 2 });
    const body = await (await fetch(`${base}/api/models/kokoro/status`)).json();
    expect(body).toEqual({ model: "kokoro", busy: true, queue: 2 });
  });

  test("status is idle when nothing is generating", async () => {
    const { base } = startServer();
    const body = await (await fetch(`${base}/api/models/kokoro/status`)).json();
    expect(body).toEqual({ model: "kokoro", busy: false, queue: 0 });
  });

  test("the start/stop endpoints are gone", async () => {
    const { base } = startServer();
    for (const path of ["/api/models/kokoro/start", "/api/models/kokoro/stop"]) {
      const res = await fetch(`${base}${path}`, { method: "POST" });
      expect(res.status).toBe(404);
      expect((await res.json()).error).toBe("Not found");
    }
  });

  test("status and speak return 404 for unknown models", async () => {
    const { base } = startServer();
    for (const [method, path] of [
      ["GET", "/api/models/nope/status"],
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
    const { base, audioLibrary } = startServer();
    const res = await fetch(`${base}/api/models/kokoro/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hello world" }),
    });
    expect(res.status).toBe(201);
    const record = await res.json();
    expect(record.modelId).toBe("kokoro");
    expect(record.url).toMatch(/^\/api\/audio\//);
    expect(record.text).toBe("hello world");

    // The text lands on the stored record and shows up in listings.
    expect(audioLibrary.get(record.id).text).toBe("hello world");
    const list = await (await fetch(`${base}/api/audio`)).json();
    expect(list.audio.find((r) => r.id === record.id).text).toBe("hello world");

    // The stored file is retrievable.
    const fileRes = await fetch(`${base}${record.url}`);
    expect(fileRes.status).toBe(200);
    expect(fileRes.headers.get("content-type")).toBe("audio/wav");
    expect(await fileRes.text()).toContain("RIFF");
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

describe("HTTP API: MP3 download (on-demand ffmpeg conversion)", () => {
  /** Minimal valid PCM WAV: canonical 44-byte header + silence. */
  function makeWav(sampleRate = 8000, samples = 1600) {
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + samples * 2, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16); // fmt chunk size
    header.writeUInt16LE(1, 20); // PCM
    header.writeUInt16LE(1, 22); // mono
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * 2, 28); // byte rate
    header.writeUInt16LE(2, 32); // block align
    header.writeUInt16LE(16, 34); // bits per sample
    header.write("data", 36);
    header.writeUInt32LE(samples * 2, 40);
    return Buffer.concat([header, Buffer.alloc(samples * 2)]);
  }

  test("GET ?format=mp3 converts on demand and returns audio/mpeg bytes", async () => {
    const { base, audioLibrary } = startServer();
    const record = audioLibrary.save({ modelId: "kokoro", bytes: makeWav() });

    const res = await fetch(`${base}/api/audio/${record.id}?format=mp3`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(res.headers.get("content-disposition")).toBe(
      `attachment; filename="${record.filename.replace(/\.wav$/, ".mp3")}"`,
    );
    const bytes = new Uint8Array(await res.arrayBuffer());
    // Real libmp3lame output: an ID3v2 tag (ffmpeg ≥ n9 writes one)
    // or a raw MPEG frame sync word — not an error body.
    expect(bytes.length).toBeGreaterThan(0);
    const isId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33; // "ID3"
    const isFrameSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
    expect(isId3 || isFrameSync).toBe(true);

    // Nothing is stored: no new record, and the WAV route still serves WAV.
    const list = await (await fetch(`${base}/api/audio`)).json();
    expect(list.audio.map((r) => r.id)).toEqual([record.id]);
    const wavRes = await fetch(`${base}/api/audio/${record.id}`);
    expect(wavRes.headers.get("content-type")).toBe("audio/wav");
  });

  test("unknown id 404s before any conversion", async () => {
    const { base } = startServer();
    const res = await fetch(`${base}/api/audio/nope?format=mp3`);
    expect(res.status).toBe(404);
    expect((await res.json()).error).toMatch(/Unknown audio id/);
  });

  test("missing ffmpeg returns 503 with the install hint", async () => {
    const { base, audioLibrary } = startServer();
    const record = audioLibrary.save({ modelId: "kokoro", bytes: makeWav() });

    const originalPath = process.env.PATH;
    process.env.PATH = ""; // the scan is per-request
    try {
      const res = await fetch(`${base}/api/audio/${record.id}?format=mp3`);
      expect(res.status).toBe(503);
      const body = await res.json();
      expect(body.error).toContain("ffmpeg not found");
      expect(body.error).toContain("sudo pacman -S ffmpeg");
    } finally {
      process.env.PATH = originalPath;
    }
  });
});

describe("HTTP API: readiness checks (docs/decisions.md)", () => {
  /** Writes a real file of `bytes` size into a temp dir; returns its path. */
  function modelFile(name, bytes = 16) {
    const dir = mkdtempSync(join(tmpdir(), "tts-routes-"));
    const path = join(dir, name);
    writeFileSync(path, new Uint8Array(bytes));
    return path;
  }

  test("health reports the llama-tts binary's existence", async () => {
    const path = modelFile("llama-tts");
    const { base } = startServer({ config: { llamaTtsPath: path } });
    const body = await (await fetch(`${base}/api/health`)).json();
    expect(body.llamaTts).toEqual({ path, exists: true });
    expect(body.llamaTtsPath).toBe(path);
  });

  test("health reports a missing binary, and null without config", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tts-routes-"));
    const path = join(dir, "nope");
    const { base } = startServer({ config: { llamaTtsPath: path } });
    const body = await (await fetch(`${base}/api/health`)).json();
    expect(body.llamaTts).toEqual({ path, exists: false });

    const bare = startServer();
    const bareBody = await (await fetch(`${bare.base}/api/health`)).json();
    expect(bareBody.llamaTts).toBeNull();
  });

  test("speak pre-flight returns a descriptive 503 when the binary is missing", async () => {
    // Real ttsService with a runner that would fail loudly if the
    // pre-flight were skipped; the binary path does not exist.
    const config = { llamaTtsPath: join(mkdtempSync(join(tmpdir(), "tts-routes-")), "no-binary") };
    const { base, audioLibrary } = startServer({
      config,
      ttsService: createTtsService({
        runner: { run: async () => { throw new Error("runner must not be called"); } },
        audioLibrary: null,
        config,
      }),
    });
    const res = await fetch(`${base}/api/models/kokoro/speak`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "hi" }),
    });
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toContain("llama-tts binary not found");
  });

  test("model views report availability, missing files, and download command", async () => {
    const path = modelFile("k.gguf");
    const { base } = startServer({
      modelList: [
        {
          id: "present",
          displayName: "Present",
          modelPath: path,
          downloadCommand: "llama serve -hf ggml-org/chatterbox-GGUF:Q8_0",
        },
        { id: "absent", displayName: "Absent", modelPath: "/gone.gguf" },
      ],
    });
    const body = await (await fetch(`${base}/api/models`)).json();
    expect(body.models[0]).toMatchObject({
      id: "present",
      available: true,
      missing: [],
      downloadCommand: "llama serve -hf ggml-org/chatterbox-GGUF:Q8_0",
    });
    expect(body.models[1]).toMatchObject({
      id: "absent",
      available: false,
      missing: [{ kind: "model", path: "/gone.gguf" }],
      downloadCommand: null,
    });
  });
});
