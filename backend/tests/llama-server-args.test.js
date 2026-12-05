import { describe, test, expect } from "bun:test";
import { buildLlamaServerArgs } from "../src/models/llama-server.js";

const config = { llamaServerPath: "/usr/local/bin/llama-server" };
const model = {
  id: "kokoro",
  modelPath: "/models/kokoro.gguf",
  port: 9940,
  args: ["-ngl", "99", "--tts-voice", "af_heart"],
};

describe("buildLlamaServerArgs", () => {
  test("builds an argv array with required flags", () => {
    expect(buildLlamaServerArgs(model, config)).toEqual([
      "/usr/local/bin/llama-server",
      "-m",
      "/models/kokoro.gguf",
      "--host",
      "127.0.0.1",
      "--port",
      "9940",
      "--no-webui",
      "-ngl",
      "99",
      "--tts-voice",
      "af_heart",
    ]);
  });

  test("appends model-specific args after the required flags", () => {
    const args = buildLlamaServerArgs(model, config);
    const portFlagIndex = args.indexOf("--port");
    expect(args[portFlagIndex + 1]).toBe("9940");
    expect(args.slice(-3)).toEqual(["-ngl", "99", "--tts-voice", "af_heart"].slice(-3));
  });

  test("returns only an array of strings (never a shell string)", () => {
    const args = buildLlamaServerArgs({ ...model, args: [] }, config);
    expect(Array.isArray(args)).toBe(true);
    expect(args.every((a) => typeof a === "string")).toBe(true);
  });

  test("handles models without extra args", () => {
    const args = buildLlamaServerArgs({ ...model, args: [] }, config);
    expect(args).toHaveLength(8); // bin, -m, path, --host, ip, --port, port, --no-webui
  });
});