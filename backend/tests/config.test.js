import { describe, test, expect } from "bun:test";
import { validateConfig, loadConfig, ConfigError } from "../src/config.js";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const validModel = {
  id: "kokoro",
  displayName: "Kokoro",
  modelPath: "/models/kokoro.gguf",
  port: 9940,
  args: ["-ngl", "99"],
};

const validConfig = () => ({ llamaServerPath: "/usr/bin/llama-server", models: [validModel] });

describe("validateConfig", () => {
  test("accepts a valid config and applies defaults", () => {
    const config = validateConfig(validConfig());
    expect(config.llamaServerPath).toBe("/usr/bin/llama-server");
    expect(config.server).toEqual({ host: "127.0.0.1", port: 3100 });
    expect(config.process.startupTimeoutMs).toBe(90_000);
    expect(config.models[0].args).toEqual(["-ngl", "99"]);
  });

  test("expands ~ in paths", () => {
    const config = validateConfig({
      ...validConfig(),
      models: [{ ...validModel, modelPath: "~/models/kokoro.gguf" }],
    });
    expect(config.models[0].modelPath.startsWith("/root") || !config.models[0].modelPath.startsWith("~")).toBe(true);
    expect(config.models[0].modelPath).not.toContain("~/");
  });

  test("rejects missing llamaServerPath", () => {
    expect(() => validateConfig({ models: [validModel] })).toThrow(ConfigError);
  });

  test("rejects empty models array", () => {
    expect(() => validateConfig({ llamaServerPath: "/x", models: [] })).toThrow(/non-empty array/);
  });

  test("rejects duplicate model ids", () => {
    const config = { llamaServerPath: "/x", models: [validModel, { ...validModel, port: 9941 }] };
    expect(() => validateConfig(config)).toThrow(/Duplicate model id/);
  });

  test("rejects duplicate ports", () => {
    const config = { llamaServerPath: "/x", models: [validModel, { ...validModel, id: "other" }] };
    expect(() => validateConfig(config)).toThrow(/Duplicate model port/);
  });

  test("rejects invalid ports", () => {
    for (const port of [0, 70000, 9940.5, "9940"]) {
      expect(() => validateConfig({ ...validConfig(), models: [{ ...validModel, port }] })).toThrow(
        /port/
      );
    }
  });

  test("rejects args given as a shell command string", () => {
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, args: "-ngl 99" }] })
    ).toThrow(/array of strings/);
  });

  test("rejects non-string entries in args", () => {
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, args: ["-ngl", 99] }] })
    ).toThrow(/array of strings/);
  });

  test("defaults tts.titleMaxChars and accepts an override", () => {
    expect(validateConfig(validConfig()).tts.titleMaxChars).toBe(30);
    const config = validateConfig({ ...validConfig(), tts: { titleMaxChars: 60 } });
    expect(config.tts.titleMaxChars).toBe(60);
  });

  test("rejects invalid tts.titleMaxChars", () => {
    expect(() => validateConfig({ ...validConfig(), tts: { titleMaxChars: 0 } })).toThrow(ConfigError);
    expect(() => validateConfig({ ...validConfig(), tts: { titleMaxChars: "50" } })).toThrow(ConfigError);
  });

  test("defaults displayName and args", () => {
    const config = validateConfig({
      llamaServerPath: "/x",
      models: [{ id: "m", modelPath: "/m.gguf", port: 9940 }],
    });
    expect(config.models[0].displayName).toBe("m");
    expect(config.models[0].args).toEqual([]);
  });
});

describe("loadConfig", () => {
  const tempDir = () => mkdtempSync(join(tmpdir(), "tts-config-"));

  test("loads a valid file", () => {
    const path = join(tempDir(), "models.json");
    writeFileSync(path, JSON.stringify(validConfig()));
    expect(loadConfig(path).models).toHaveLength(1);
  });

  test("throws a helpful error for a missing file", () => {
    expect(() => loadConfig(join(tempDir(), "nope.json"))).toThrow(/Copy config\/models.example.json/);
  });

  test("throws for malformed JSON", () => {
    const path = join(tempDir(), "models.json");
    writeFileSync(path, "{ not json");
    expect(() => loadConfig(path)).toThrow(/Failed to parse/);
  });
});