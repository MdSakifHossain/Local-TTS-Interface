// Tests the one-shot runner: spawn llama-tts, FIFO queue serialization,
// timeout escalation (SIGTERM -> SIGKILL), error paths, and temp-file
// cleanup. Uses a dummy binary fixture (tests/fixtures/dummy-llama-tts.js)
// instead of a real model, so no llama-tts install is needed.

import { describe, test, expect, beforeEach } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRunner } from "../src/processes/runner.js";
import { ApiError } from "../src/errors.js";

const fixture = join(import.meta.dir, "fixtures", "dummy-llama-tts.js");
const model = { id: "dummy", modelPath: "/fake.gguf", mmprojPath: undefined, args: [] };

let tmpDir;

beforeEach(() => {
  tmpDir = mkdtempSync(join(tmpdir(), "tts-runner-"));
});

function makeRunner(options = {}) {
  return createRunner({
    config: { llamaTtsPath: fixture },
    tmpDir,
    timeoutMs: 3_000,
    shutdownGraceMs: 300,
    ...options,
  });
}

const wavFiles = () => readdirSync(tmpDir).filter((f) => f.endsWith(".wav"));

describe("runner: success", () => {
  test("returns WAV bytes and cleans up the temp file", async () => {
    const runner = makeRunner();
    const { bytes, contentType } = await runner.run({ model, text: "hello" });
    expect(contentType).toBe("audio/wav");
    expect(new TextDecoder().decode(bytes)).toContain("RIFF");
    expect(wavFiles()).toHaveLength(0);
    expect(runner.pending()).toBe(0);
  });

  test("passes voice and lang through to the binary", async () => {
    // The dummy ignores them; success proves the argv was accepted.
    const runner = makeRunner();
    const { bytes } = await runner.run({ model, text: "hi", voice: "af_heart", lang: "en" });
    expect(bytes.byteLength).toBeGreaterThan(0);
  });

  test("threads speakerFile through to the spawned argv (cloned mode)", async () => {
    // The dummy ignores unknown flags; success proves the argv was
    // accepted, and the captured buildCommand args prove speakerFile
    // reached the command builder.
    const seen = [];
    const runner = makeRunner({
      buildCommand: (m, text, voice, lang, outputPath, config, speakerFile) => {
        seen.push({ voice, speakerFile });
        return [fixture, "-m", m.modelPath, "-p", text, "--output", outputPath];
      },
    });
    const { bytes } = await runner.run({ model, text: "hi", speakerFile: "/voices/clip.wav" });
    expect(bytes.byteLength).toBeGreaterThan(0);
    expect(seen[0]).toEqual({ voice: undefined, speakerFile: "/voices/clip.wav" });
  });
});

describe("runner: failure paths", () => {
  test("non-zero exit throws ApiError 502 with stderr detail", async () => {
    const runner = makeRunner();
    const err = await runner.run({ model, text: "FAIL" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(502);
    expect(err.message).toContain("exited with code 1");
    expect(err.message).toContain("synthesis exploded");
    expect(wavFiles()).toHaveLength(0); // partial output cleaned up too
  });

  test("spawn failure throws ApiError 502", async () => {
    const runner = makeRunner({ config: { llamaTtsPath: "/nonexistent/llama-tts" } });
    const err = await runner.run({ model, text: "hello" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(502);
  });
});

describe("runner: timeout escalation", () => {
  test("times out a hanging child and kills it", async () => {
    const runner = makeRunner({ timeoutMs: 300 });
    const err = await runner.run({ model, text: "SLOW" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(504);
    expect(err.message).toContain("timed out");
    expect(wavFiles()).toHaveLength(0);
  }, 10_000);

  test("sends SIGTERM first, then SIGKILL if ignored", async () => {
    const runner = makeRunner({ timeoutMs: 300, shutdownGraceMs: 300 });
    const err = await runner.run({ model, text: "STUBBORN" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(504);
    // The stubborn child leaves a marker when SIGTERM arrives, proving
    // SIGTERM was sent before the SIGKILL escalation. The run returning
    // at all proves SIGKILL landed (otherwise we'd still be waiting).
    expect(readdirSync(tmpDir).some((f) => f.endsWith(".term"))).toBe(true);
    expect(wavFiles()).toHaveLength(0);
  }, 10_000);
});

describe("runner: busy status", () => {
  test("current() reports the model generating, null when idle", async () => {
    const runner = makeRunner();
    expect(runner.current()).toBe(null);

    const run = runner.run({ model, text: "SLOW_OK-status" }); // sleeps 200ms
    await Bun.sleep(50); // let the generation start
    expect(runner.current()).toBe("dummy");

    await run;
    expect(runner.current()).toBe(null);
  });
});

describe("runner: global FIFO queue", () => {
  test("concurrent runs are serialized in submission order", async () => {
    const eventsFile = join(tmpDir, "events.txt");
    const runner = makeRunner({ env: { ...process.env, DUMMY_TTS_EVENTS: eventsFile } });

    const runs = ["a", "b", "c"].map((id) =>
      runner.run({ model, text: `SLOW_OK-${id}` })
    );
    // All three are in flight, but only one child may run at a time.
    expect(runner.pending()).toBe(3);
    await Promise.all(runs);
    expect(runner.pending()).toBe(0);

    // start/end pairs must not interleave, and order must be FIFO.
    const lines = readFileSync(eventsFile, "utf8").trim().split("\n");
    expect(lines).toEqual([
      "start SLOW_OK-a",
      "end SLOW_OK-a",
      "start SLOW_OK-b",
      "end SLOW_OK-b",
      "start SLOW_OK-c",
      "end SLOW_OK-c",
    ]);
  }, 15_000);

  test("a failed generation does not block the queue", async () => {
    const runner = makeRunner();
    const results = await Promise.allSettled([
      runner.run({ model, text: "FAIL" }),
      runner.run({ model, text: "hello" }),
    ]);
    expect(results[0].status).toBe("rejected");
    expect(results[1].status).toBe("fulfilled");
  });
});