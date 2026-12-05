import { describe, test, expect } from "bun:test";
import { synthesize } from "../src/tts/tts-client.js";
import { ApiError } from "../src/errors.js";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dummyScript = join(import.meta.dir, "fixtures", "dummy-server.js");

let nextPort = 19700;
let activeProcs = [];

async function spawnDummy(extraArgs = []) {
  const port = nextPort++;
  const proc = Bun.spawn(
    [process.execPath, dummyScript, "--port", String(port), ...extraArgs],
    { stdout: "pipe", stderr: "pipe" }
  );
  activeProcs.push(proc);
  // Wait for /health so the server is ready.
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) break;
    } catch {}
    await Bun.sleep(50);
  }
  return port;
}

// Cleanup any leftover dummies after the suite.
process.on("exit", () => {
  for (const proc of activeProcs) {
    try { proc.kill("SIGKILL"); } catch {}
  }
});

describe("synthesize (tts-client)", () => {
  test("returns audio bytes and content type on success", async () => {
    const port = await spawnDummy();
    const { bytes, contentType } = await synthesize({ port, text: "hello" });
    expect(contentType).toBe("audio/wav");
    expect(new TextDecoder().decode(bytes)).toContain("RIFF");
  });

  test("sends voice and lang when provided", async () => {
    const port = await spawnDummy();
    // The dummy only fails on input === "FAIL", so any voice/lang is fine.
    const { bytes } = await synthesize({ port, text: "hi", voice: "af_heart", lang: "en" });
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  test("throws ApiError 502 with server detail on upstream failure", async () => {
    const port = await spawnDummy();
    const err = await synthesize({ port, text: "FAIL" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(502);
    expect(err.message).toContain("500");
    expect(err.message).toContain("synthesis exploded");
  });

  test("throws ApiError 502 when the request times out", async () => {
    const port = await spawnDummy(["--behavior", "slow-tts"]);
    const err = await synthesize({ port, text: "hello", timeoutMs: 300 }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(502);
  }, 10_000);

  test("throws ApiError 502 when the server is unreachable", async () => {
    const err = await synthesize({ port: 1, text: "hello", timeoutMs: 500 }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(502);
  });
});