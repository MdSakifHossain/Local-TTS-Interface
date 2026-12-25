import { describe, test, expect } from "bun:test";
import { createVoiceLibrary } from "../src/voices/library.js";
import { mkdtempSync, readFileSync, existsSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ApiError } from "../src/errors.js";

const tempDir = () => mkdtempSync(join(tmpdir(), "tts-voices-"));

describe("voice library", () => {
  test("add writes a file and returns a record", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const bytes = new Uint8Array([1, 2, 3, 4]);

    const record = lib.add({ name: "My Voice", bytes });
    expect(record.name).toBe("My Voice");
    expect(record.bytes).toBe(4);
    expect(record.contentType).toBe("audio/wav");
    expect(record.url).toBe(`/api/voices/${record.id}/file`);
    expect(record.filename.endsWith(".wav")).toBe(true);
    expect(existsSync(join(dir, record.filename))).toBe(true);
    expect([...readFileSync(join(dir, record.filename))]).toEqual([1, 2, 3, 4]);
  });

  test("add stores mp3 files with a .mp3 filename", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const record = lib.add({ name: "clip", bytes: new Uint8Array([9]), contentType: "audio/mpeg" });
    expect(record.filename.endsWith(".mp3")).toBe(true);
    expect(record.contentType).toBe("audio/mpeg");
  });

  test("add trims the name and rejects empty names", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const record = lib.add({ name: "  spaced  ", bytes: new Uint8Array([1]) });
    expect(record.name).toBe("spaced");

    const err = (() => { try { lib.add({ name: "   ", bytes: new Uint8Array([2]) }); } catch (e) { return e; } })();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
  });

  test("add rejects unsupported content types", () => {
    const lib = createVoiceLibrary({ dir: tempDir() });
    const err = (() => {
      try { lib.add({ name: "x", bytes: new Uint8Array([1]), contentType: "audio/ogg" }); } catch (e) { return e; }
    })();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
  });

  test("add rejects duplicate names with 409", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    lib.add({ name: "dupe", bytes: new Uint8Array([1]) });

    const err = (() => { try { lib.add({ name: "dupe", bytes: new Uint8Array([2]) }); } catch (e) { return e; } })();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(409);
    expect(lib.list()).toHaveLength(1);
  });

  test("a name freed by remove can be reused", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const record = lib.add({ name: "reusable", bytes: new Uint8Array([1]) });
    lib.remove(record.id);
    expect(lib.add({ name: "reusable", bytes: new Uint8Array([2]) }).name).toBe("reusable");
  });

  test("list returns records newest first", async () => {
    const lib = createVoiceLibrary({ dir: tempDir() });
    const a = lib.add({ name: "a", bytes: new Uint8Array([1]) });
    await Bun.sleep(5);
    const b = lib.add({ name: "b", bytes: new Uint8Array([2]) });
    expect(lib.list().map((r) => r.id)).toEqual([b.id, a.id]);
  });

  test("get throws ApiError 404 for unknown ids", () => {
    const lib = createVoiceLibrary({ dir: tempDir() });
    const err = (() => { try { lib.get("nope"); } catch (e) { return e; } })();
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(404);
  });

  test("remove deletes the file and the record", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const record = lib.add({ name: "gone", bytes: new Uint8Array([9]) });

    lib.remove(record.id);
    expect(lib.list()).toHaveLength(0);
    expect(existsSync(join(dir, record.filename))).toBe(false);
  });

  test("records survive a restart (index.json persisted)", () => {
    const dir = tempDir();
    const first = createVoiceLibrary({ dir });
    const record = first.add({ name: "persisted", bytes: new Uint8Array([7]), contentType: "audio/mpeg" });

    const second = createVoiceLibrary({ dir });
    expect(second.get(record.id).id).toBe(record.id);
    expect(second.get(record.id).name).toBe("persisted");
    expect(second.get(record.id).contentType).toBe("audio/mpeg");
    expect(second.list()).toHaveLength(1);
    // The file is still on disk and loadable through the reopened library.
    expect([...readFileSync(second.pathOf(second.get(record.id)))]).toEqual([7]);
  });

  test("filenames are sanitized for odd voice names", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    const record = lib.add({ name: "../evil/../weird name!", bytes: new Uint8Array([1]) });
    // No path separators and the file lands inside the library dir.
    expect(record.filename).not.toContain("/");
    expect(record.filename).not.toContain("\\");
    expect(record.filename).not.toContain(" ");
    expect(existsSync(join(dir, record.filename))).toBe(true);
    expect(lib.pathOf(record)).toBe(join(dir, record.filename));
  });

  test("corrupt index throws instead of silently resetting", () => {
    const dir = tempDir();
    const lib = createVoiceLibrary({ dir });
    lib.add({ name: "m", bytes: new Uint8Array([1]) });
    writeFileSync(join(dir, "index.json"), "{ corrupt");
    expect(() => createVoiceLibrary({ dir })).toThrow(/corrupt/);
  });
});