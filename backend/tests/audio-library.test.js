import { describe, test, expect } from "bun:test";
import { createAudioLibrary } from "../src/audio/library.js";
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ApiError } from "../src/errors.js";

const tempDir = () => mkdtempSync(join(tmpdir(), "tts-audio-"));

describe("audio library", () => {
  test("save writes a file and returns a record", () => {
    const dir = tempDir();
    const lib = createAudioLibrary({ dir });
    const bytes = new Uint8Array([1, 2, 3, 4]);

    const record = lib.save({ modelId: "kokoro", bytes });
    expect(record.modelId).toBe("kokoro");
    expect(record.bytes).toBe(4);
    expect(record.contentType).toBe("audio/wav");
    expect(record.url).toBe(`/api/audio/${record.id}`);
    expect(existsSync(join(dir, record.filename))).toBe(true);
    expect([...readFileSync(join(dir, record.filename))]).toEqual([1, 2, 3, 4]);
  });

  test("save stores an optional title", () => {
    const lib = createAudioLibrary({ dir: tempDir() });
    const withTitle = lib.save({
      modelId: "m",
      bytes: new Uint8Array([1]),
      title: "Hello world",
    });
    const withoutTitle = lib.save({ modelId: "m", bytes: new Uint8Array([2]) });
    expect(withTitle.title).toBe("Hello world");
    expect(withoutTitle.title).toBeNull();
  });

  test("save stores an optional text field", () => {
    const lib = createAudioLibrary({ dir: tempDir() });
    const withText = lib.save({
      modelId: "m",
      bytes: new Uint8Array([1]),
      text: "hello world",
    });
    const withoutText = lib.save({ modelId: "m", bytes: new Uint8Array([2]) });
    expect(withText.text).toBe("hello world");
    expect(withoutText.text).toBeNull();
  });

  test("list returns records newest first", async () => {
    const lib = createAudioLibrary({ dir: tempDir() });
    const a = lib.save({ modelId: "m", bytes: new Uint8Array([1]) });
    await Bun.sleep(5);
    const b = lib.save({ modelId: "m", bytes: new Uint8Array([2]) });
    expect(lib.list().map((r) => r.id)).toEqual([b.id, a.id]);
  });

  test("get throws ApiError 404 for unknown ids", () => {
    const lib = createAudioLibrary({ dir: tempDir() });
    const err = (() => { try { lib.get("nope"); } catch (e) { return e; } })();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(404);
  });

  test("remove deletes the file and the record", () => {
    const dir = tempDir();
    const lib = createAudioLibrary({ dir });
    const record = lib.save({ modelId: "m", bytes: new Uint8Array([9]) });

    lib.remove(record.id);
    expect(lib.list()).toHaveLength(0);
    expect(existsSync(join(dir, record.filename))).toBe(false);
  });

  test("records survive a restart (index.json persisted)", () => {
    const dir = tempDir();
    const first = createAudioLibrary({ dir });
    const record = first.save({ modelId: "m", bytes: new Uint8Array([7]), text: "persisted text" });

    const second = createAudioLibrary({ dir });
    expect(second.get(record.id).id).toBe(record.id);
    expect(second.get(record.id).text).toBe("persisted text");
    expect(second.list()).toHaveLength(1);
  });

  test("filenames are sanitized for odd model ids", () => {
    const dir = tempDir();
    const lib = createAudioLibrary({ dir });
    const record = lib.save({ modelId: "../evil/../weird name!", bytes: new Uint8Array([1]) });
    // No path separators and the file lands inside the library dir.
    expect(record.filename).not.toContain("/");
    expect(record.filename).not.toContain("\\");
    expect(record.filename).not.toContain(" ");
    expect(existsSync(join(dir, record.filename))).toBe(true);
    expect(lib.pathOf(record)).toBe(join(dir, record.filename));
  });

  test("corrupt index throws instead of silently resetting", () => {
    const dir = tempDir();
    const lib = createAudioLibrary({ dir });
    lib.save({ modelId: "m", bytes: new Uint8Array([1]) });
    writeFileSync(join(dir, "index.json"), "{ corrupt");
    expect(() => createAudioLibrary({ dir })).toThrow(/corrupt/);
  });

  test("clear deletes all records and files", () => {
    const dir = tempDir();
    const lib = createAudioLibrary({ dir });
    const r1 = lib.save({ modelId: "m", bytes: new Uint8Array([1]) });
    const r2 = lib.save({ modelId: "m", bytes: new Uint8Array([2]) });
    expect(lib.list()).toHaveLength(2);

    const result = lib.clear();
    expect(result).toEqual([]);
    expect(lib.list()).toHaveLength(0);
    expect(existsSync(join(dir, r1.filename))).toBe(false);
    expect(existsSync(join(dir, r2.filename))).toBe(false);
  });
});