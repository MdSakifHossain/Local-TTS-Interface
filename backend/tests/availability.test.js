// Unit tests for the readiness-detection module (docs/decisions.md
// "Readiness checks"): "missing" = not exists or 0 bytes, and detection is
// re-run on every call (no caching), so files landing mid-session are
// picked up.

import { describe, test, expect } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkBinary, checkModel } from "../src/models/availability.js";

function tempDir() {
  return mkdtempSync(join(tmpdir(), "tts-availability-"));
}

function makeFile(dir, name, bytes = 16) {
  const path = join(dir, name);
  writeFileSync(path, new Uint8Array(bytes));
  return path;
}

describe("checkBinary", () => {
  test("reports an existing binary", () => {
    const dir = tempDir();
    const path = makeFile(dir, "llama-tts");
    expect(checkBinary({ llamaTtsPath: path })).toEqual({ path, exists: true });
  });

  test("reports a missing binary", () => {
    const dir = tempDir();
    const path = join(dir, "nope");
    expect(checkBinary({ llamaTtsPath: path })).toEqual({ path, exists: false });
  });

  test("a 0-byte file counts as missing (HF cache stub)", () => {
    const dir = tempDir();
    const path = makeFile(dir, "llama-tts", 0);
    expect(checkBinary({ llamaTtsPath: path }).exists).toBe(false);
  });
});

describe("checkModel", () => {
  const model = (over = {}) => ({
    modelPath: "/models/k.gguf",
    mmprojPath: null,
    ...over,
  });

  test("available when the model file exists", () => {
    const dir = tempDir();
    const m = model({ modelPath: makeFile(dir, "k.gguf") });
    expect(checkModel(m)).toEqual({ available: true, missing: [] });
  });

  test("available when model and mmproj both exist", () => {
    const dir = tempDir();
    const m = model({
      modelPath: makeFile(dir, "k.gguf"),
      mmprojPath: makeFile(dir, "mmproj.gguf"),
    });
    expect(checkModel(m)).toEqual({ available: true, missing: [] });
  });

  test("lists a missing model file", () => {
    const dir = tempDir();
    const m = model({ modelPath: join(dir, "gone.gguf") });
    expect(checkModel(m)).toEqual({
      available: false,
      missing: [{ kind: "model", path: join(dir, "gone.gguf") }],
    });
  });

  test("lists a missing mmproj file after the model file", () => {
    const dir = tempDir();
    const modelPath = makeFile(dir, "k.gguf");
    const mmprojPath = join(dir, "gone.gguf");
    const m = model({ modelPath, mmprojPath });
    expect(checkModel(m)).toEqual({
      available: false,
      missing: [{ kind: "mmproj", path: mmprojPath }],
    });
  });

  test("a 0-byte model file counts as missing", () => {
    const dir = tempDir();
    const m = model({ modelPath: makeFile(dir, "k.gguf", 0) });
    expect(checkModel(m).available).toBe(false);
  });

  test("re-checks on every call: a download landing mid-session is picked up", () => {
    const dir = tempDir();
    const path = join(dir, "k.gguf");
    const m = model({ modelPath: path });
    expect(checkModel(m).available).toBe(false);
    makeFile(dir, "k.gguf");
    expect(checkModel(m).available).toBe(true);
  });
});