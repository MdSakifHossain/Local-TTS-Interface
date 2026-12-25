import { describe, test, expect } from "bun:test";
import { buildLlamaTtsArgs } from "../src/models/llama-tts.js";

const config = { llamaTtsPath: "/usr/local/bin/llama-tts" };
const out = "/tmp/tts/out.wav";

describe("buildLlamaTtsArgs", () => {
  test("builds the full argv with mmproj, voice, and output", () => {
    const model = {
      id: "kokoro",
      modelPath: "/models/Kokoro-82M-F32.gguf",
      mmprojPath: "/models/mmproj-Kokoro-82M-F16.gguf",
      args: [],
    };
    expect(buildLlamaTtsArgs(model, "Hello", "af_heart", undefined, out, config)).toEqual([
      "/usr/local/bin/llama-tts",
      "-m",
      "/models/Kokoro-82M-F32.gguf",
      "-mm",
      "/models/mmproj-Kokoro-82M-F16.gguf",
      "-p",
      "Hello",
      "--tts-voice",
      "af_heart",
      "--output",
      out,
    ]);
  });

  test("omits mmproj, voice, and lang when not provided", () => {
    const model = { id: "soprano", modelPath: "/models/soprano.gguf", args: [] };
    expect(buildLlamaTtsArgs(model, "Hello", undefined, undefined, out, config)).toEqual([
      "/usr/local/bin/llama-tts",
      "-m",
      "/models/soprano.gguf",
      "-p",
      "Hello",
      "--output",
      out,
    ]);
  });

  test("passes per-model extra args (e.g. Soprano --temp 0) before --output", () => {
    const model = { id: "soprano", modelPath: "/models/soprano.gguf", args: ["--temp", "0"] };
    const args = buildLlamaTtsArgs(model, "Hello", undefined, undefined, out, config);
    expect(args.indexOf("--temp")).toBeLessThan(args.indexOf("--output"));
    expect(args[args.indexOf("--temp") + 1]).toBe("0");
  });

  test("passes --tts-lang for models that need it (chatterbox)", () => {
    const model = { id: "chatterbox", modelPath: "/models/chatterbox.gguf", args: [] };
    const args = buildLlamaTtsArgs(model, "Hello", undefined, "en", out, config);
    expect(args).toContain("--tts-lang");
    expect(args[args.indexOf("--tts-lang") + 1]).toBe("en");
  });

  test("a speaker file selects cloned mode: --tts-speaker-file, no --tts-voice", () => {
    const model = { id: "chatterbox", modelPath: "/models/chatterbox.gguf", args: [] };
    const args = buildLlamaTtsArgs(model, "Hello", undefined, "en", out, config, "/voices/clip.wav");
    expect(args).toContain("--tts-speaker-file");
    expect(args[args.indexOf("--tts-speaker-file") + 1]).toBe("/voices/clip.wav");
    expect(args).not.toContain("--tts-voice");
  });

  test("the speaker file wins over a voice value (the flags are mutually exclusive)", () => {
    const model = { id: "chatterbox", modelPath: "/models/chatterbox.gguf", args: [] };
    const args = buildLlamaTtsArgs(model, "Hello", "af_heart", undefined, out, config, "/voices/clip.wav");
    expect(args).toContain("--tts-speaker-file");
    expect(args).not.toContain("--tts-voice");
  });

  test("returns only an array of strings (never a shell string)", () => {
    const model = { id: "m", modelPath: "/models/m.gguf", args: [] };
    const args = buildLlamaTtsArgs(model, "Hello", "v", "en", out, config);
    expect(Array.isArray(args)).toBe(true);
    expect(args.every((a) => typeof a === "string")).toBe(true);
  });
});