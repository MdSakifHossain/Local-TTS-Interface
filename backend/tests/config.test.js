import { describe, test, expect } from "bun:test";
import { validateConfig, loadConfig, ConfigError } from "../src/config.js";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const validModel = {
  id: "kokoro",
  displayName: "Kokoro",
  modelPath: "/models/kokoro.gguf",
  args: ["-ngl", "99"],
};

const validConfig = () => ({
  llamaTtsPath: "/usr/bin/llama-tts",
  models: [validModel],
});

describe("validateConfig", () => {
  test("accepts a valid config and applies defaults", () => {
    const config = validateConfig(validConfig());
    expect(config.server).toEqual({ host: "127.0.0.1", port: 3100 });
    expect(config.process.shutdownGraceMs).toBe(5_000);
    expect(config.tts.timeoutMs).toBe(120_000);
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

  test("rejects missing llamaTtsPath", () => {
    const { llamaTtsPath, ...rest } = validConfig();
    expect(() => validateConfig(rest)).toThrow(/llamaTtsPath/);
  });

  test("rejects empty models array", () => {
    expect(() => validateConfig({ ...validConfig(), models: [] })).toThrow(/non-empty array/);
  });

  test("rejects duplicate model ids", () => {
    const config = { ...validConfig(), models: [validModel, { ...validModel, modelPath: "/other.gguf" }] };
    expect(() => validateConfig(config)).toThrow(/Duplicate model id/);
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

  test("defaults voicesDir to 'voices' and expands ~", () => {
    expect(validateConfig(validConfig()).voicesDir).toBe("voices");
    const config = validateConfig({ ...validConfig(), voicesDir: "~/my-voices" });
    expect(config.voicesDir.startsWith("~/")).toBe(false);
    expect(config.voicesDir).not.toContain("~/");
  });

  test("defaults voiceCloning to false and accepts true", () => {
    expect(validateConfig(validConfig()).models[0].voiceCloning).toBe(false);
    const config = validateConfig({
      ...validConfig(),
      models: [{ ...validModel, voiceCloning: true }],
    });
    expect(config.models[0].voiceCloning).toBe(true);
  });

  test("rejects a non-boolean voiceCloning", () => {
    for (const value of ["yes", 1, 0, null, {}]) {
      expect(() =>
        validateConfig({ ...validConfig(), models: [{ ...validModel, voiceCloning: value }] })
      ).toThrow(/voiceCloning must be a boolean/);
    }
  });

  test("rejects invalid tts.titleMaxChars", () => {
    expect(() => validateConfig({ ...validConfig(), tts: { titleMaxChars: 0 } })).toThrow(ConfigError);
    expect(() => validateConfig({ ...validConfig(), tts: { titleMaxChars: "50" } })).toThrow(ConfigError);
  });

  test("defaults displayName and args", () => {
    const config = validateConfig({
      ...validConfig(),
      models: [{ id: "m", modelPath: "/m.gguf" }],
    });
    expect(config.models[0].displayName).toBe("m");
    expect(config.models[0].args).toEqual([]);
  });

  // --- Schema v2 fields (TODO.md A3; A6 removed the legacy fields) ---

  test("defaults per-model schema v2 fields to null", () => {
    const config = validateConfig(validConfig());
    expect(config.llamaTtsPath).toBe("/usr/bin/llama-tts");
    expect(config.models[0].mmprojPath).toBeNull();
    expect(config.models[0].lang).toBeNull();
  });

  test("accepts llamaTtsPath and per-model mmprojPath / lang", () => {
    const config = validateConfig({
      ...validConfig(),
      llamaTtsPath: "/usr/bin/llama-tts",
      models: [{ ...validModel, mmprojPath: "~/models/mmproj.gguf", lang: "en" }],
    });
    expect(config.llamaTtsPath).toBe("/usr/bin/llama-tts");
    expect(config.models[0].mmprojPath).not.toContain("~/");
    expect(config.models[0].lang).toBe("en");
  });

  test("expands ~ in llamaTtsPath and mmprojPath", () => {
    const config = validateConfig({
      ...validConfig(),
      llamaTtsPath: "~/bin/llama-tts",
      models: [{ ...validModel, mmprojPath: "~/models/mmproj.gguf" }],
    });
    expect(config.llamaTtsPath.startsWith("~/")).toBe(false);
    expect(config.models[0].mmprojPath.startsWith("~/")).toBe(false);
  });

  test("rejects invalid schema v2 fields", () => {
    expect(() => validateConfig({ ...validConfig(), llamaTtsPath: 42 })).toThrow(/llamaTtsPath/);
    expect(() => validateConfig({ ...validConfig(), llamaTtsPath: "  " })).toThrow(/llamaTtsPath/);
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, lang: 5 }] })
    ).toThrow(/lang/);
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, mmprojPath: "" }] })
    ).toThrow(/mmprojPath/);
  });

  test("defaults downloadCommand to null and accepts an override", () => {
    expect(validateConfig(validConfig()).models[0].downloadCommand).toBeNull();

    const command = "llama serve -hf ggml-org/chatterbox-GGUF:Q8_0";
    const config = validateConfig({
      ...validConfig(),
      models: [{ ...validModel, downloadCommand: command }],
    });
    expect(config.models[0].downloadCommand).toBe(command);
  });

  test("rejects an invalid downloadCommand", () => {
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, downloadCommand: "" }] })
    ).toThrow(/downloadCommand/);
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, downloadCommand: 42 }] })
    ).toThrow(/downloadCommand/);
    expect(() =>
      validateConfig({ ...validConfig(), models: [{ ...validModel, downloadCommand: null }] })
    ).toThrow(/downloadCommand/);
  });

  test("validates tts.timeoutMs as a positive integer", () => {
    expect(validateConfig({ ...validConfig(), tts: { timeoutMs: 5_000 } }).tts.timeoutMs).toBe(5_000);
    expect(() => validateConfig({ ...validConfig(), tts: { timeoutMs: 0 } })).toThrow(ConfigError);
    expect(() => validateConfig({ ...validConfig(), tts: { timeoutMs: "5000" } })).toThrow(ConfigError);
    expect(() => validateConfig({ ...validConfig(), tts: { timeoutMs: 1.5 } })).toThrow(ConfigError);
  });

  test("validates process.shutdownGraceMs as a positive integer", () => {
    const config = validateConfig({
      ...validConfig(),
      process: { shutdownGraceMs: 1_000 },
    });
    expect(config.process.shutdownGraceMs).toBe(1_000);
    expect(() =>
      validateConfig({ ...validConfig(), process: { shutdownGraceMs: 0 } })
    ).toThrow(ConfigError);
    expect(() =>
      validateConfig({ ...validConfig(), process: { shutdownGraceMs: "5000" } })
    ).toThrow(ConfigError);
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