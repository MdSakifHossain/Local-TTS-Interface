import { describe, test, expect } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { titleFromText, createTtsService } from "../src/tts/service.js";
import { createVoiceLibrary } from "../src/voices/library.js";
import { ApiError } from "../src/errors.js";

describe("titleFromText", () => {
  test("short single line is kept whole", () => {
    expect(titleFromText("Hello there")).toBe("Hello there");
  });

  test("first line longer than 30 chars is truncated with ellipsis", () => {
    const title = titleFromText("This first line is definitely way too long");
    expect(title).toBe("This first line is definitely…");
    expect(title.length).toBe(30); // 29 chars + ellipsis (trailing space trimmed)
  });

  test("short lines accumulate across lines until 30 chars", () => {
    const title = titleFromText("One two three\nfour five six\nseven eight nine");
    expect(title).toBe("One two three four five six se…");
    expect(title.length).toBe(31); // 30 chars + ellipsis
  });

  test("text shorter than 30 chars overall is kept whole", () => {
    expect(titleFromText("Hi\nthere")).toBe("Hi there");
  });

  test("blank lines are skipped, lines are trimmed", () => {
    expect(titleFromText("\n\n   spaced out   \nnext line here now ok")).toBe(
      "spaced out next line here now…",
    );
  });

  test("custom maxChars is respected", () => {
    expect(titleFromText("This first line is definitely way too long", 60)).toBe(
      "This first line is definitely way too long",
    );
    expect(titleFromText("short\nline", 2)).toBe("sh…");
  });

  test("CRLF line endings are handled", () => {
    expect(titleFromText("first line here\r\nsecond line ok")).toBe(
      "first line here second line ok",
    );
  });
});

describe("createTtsService", () => {
  const model = {
    id: "dummy",
    modelPath: "/fake.gguf",
    mmprojPath: null,
    lang: null,
    args: [],
    voices: ["af_heart", "bf_emma"],
    defaultVoice: "af_heart",
  };

  function makeService({ titleMaxChars } = {}) {
    const calls = [];
    const runner = {
      run: async (args) => {
        calls.push(args);
        return { bytes: new TextEncoder().encode("RIFF"), contentType: "audio/wav" };
      },
    };
    const audioLibrary = {
      save: (record) => {
        calls.push({ saved: record });
        return { id: "rec-1", ...record };
      },
    };
    const service = createTtsService({
      runner,
      audioLibrary,
      ...(titleMaxChars !== undefined ? { titleMaxChars } : {}),
    });
    return { service, calls };
  }

  test("delegates to the runner and stores the record with a title", async () => {
    const { service, calls } = makeService();
    const record = await service.speak(model, { text: "hello world" });

    const runCall = calls.find((c) => c.text !== undefined);
    expect(runCall.model).toBe(model);
    expect(runCall.text).toBe("hello world");
    // No explicit voice/lang: the model default voice is used, lang stays unset.
    expect(runCall.voice).toBe("af_heart");
    expect(runCall.lang).toBeUndefined();

    const saved = calls.find((c) => c.saved).saved;
    expect(saved.modelId).toBe("dummy");
    expect(saved.voice).toBe("af_heart");
    expect(saved.title).toBe("hello world");
    expect(record.id).toBe("rec-1");
  });

  test("explicit voice and lang override the model defaults", async () => {
    const { service, calls } = makeService();
    await service.speak(model, { text: "hi", voice: "bf_emma", lang: "en" });
    const runCall = calls.find((c) => c.text !== undefined);
    expect(runCall.voice).toBe("bf_emma");
    expect(runCall.lang).toBe("en");
  });

  test("the model's configured lang is passed when the request omits it", async () => {
    const { service, calls } = makeService();
    await service.speak({ ...model, lang: "en" }, { text: "hi" });
    const runCall = calls.find((c) => c.text !== undefined);
    expect(runCall.lang).toBe("en");
  });

  test("rejects an unknown voice with a 400 before spawning", async () => {
    const { service, calls } = makeService();
    const err = await service.speak(model, { text: "hi", voice: "nope" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/Unknown voice 'nope'/);
    expect(calls).toHaveLength(0); // nothing reached the runner or the library
  });

  test("models without a voice list accept any voice", async () => {
    const { service, calls } = makeService();
    await service.speak({ ...model, voices: [], defaultVoice: null }, { text: "hi" });
    const runCall = calls.find((c) => c.text !== undefined);
    expect(runCall.voice).toBeUndefined();
  });

  test("runner failures propagate (e.g. timeout 504)", async () => {
    const runner = {
      run: async () => {
        throw new ApiError("llama-tts timed out", 504);
      },
    };
    const audioLibrary = { save: () => {} };
    const service = createTtsService({ runner, audioLibrary });
    const err = await service.speak(model, { text: "hi" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(504);
  });

  test("custom titleMaxChars is respected", async () => {
    const { service, calls } = makeService({ titleMaxChars: 5 });
    await service.speak(model, { text: "definitely longer than five" });
    const saved = calls.find((c) => c.saved).saved;
    expect(saved.title).toBe("defin…");
  });
});

describe("createTtsService: cloned voices (voice-library ids)", () => {
  const model = {
    id: "dummy",
    modelPath: "/fake.gguf",
    mmprojPath: null,
    lang: null,
    args: [],
    voices: ["af_heart"],
    defaultVoice: "af_heart",
    voiceCloning: true,
  };

  function makeSetup() {
    const dir = mkdtempSync(join(tmpdir(), "tts-clone-"));
    const voiceLibrary = createVoiceLibrary({ dir });
    const calls = [];
    const runner = {
      run: async (args) => {
        calls.push(args);
        return { bytes: new TextEncoder().encode("RIFF"), contentType: "audio/wav" };
      },
    };
    const audioLibrary = { save: (record) => ({ id: "rec-1", ...record }) };
    const service = createTtsService({ runner, audioLibrary, voiceLibrary });
    return { service, voiceLibrary, calls };
  }

  test("a library id selects cloned mode: speakerFile passed, voice omitted, record stores the id", async () => {
    const { service, voiceLibrary, calls } = makeSetup();
    const voice = voiceLibrary.add({
      name: "my-voice",
      bytes: new Uint8Array([1, 2, 3]),
      contentType: "audio/wav",
    });

    const saved = await service.speak(model, { text: "hi", voice: voice.id });
    const runCall = calls[0];
    expect(runCall.speakerFile).toBe(voiceLibrary.pathOf(voice));
    expect(runCall.voice).toBeUndefined(); // --tts-voice must be omitted in cloned mode
    expect(saved.voice).toBe(voice.id);
  });

  test("400 when the model lacks voiceCloning", async () => {
    const { service, voiceLibrary, calls } = makeSetup();
    const voice = voiceLibrary.add({
      name: "my-voice",
      bytes: new Uint8Array([1]),
      contentType: "audio/wav",
    });
    const err = await service
      .speak({ ...model, voiceCloning: false }, { text: "hi", voice: voice.id })
      .catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/does not support voice cloning/);
    expect(calls).toHaveLength(0);
  });

  test("400 when the clip file is missing on disk", async () => {
    const { service, voiceLibrary, calls } = makeSetup();
    const voice = voiceLibrary.add({
      name: "my-voice",
      bytes: new Uint8Array([1]),
      contentType: "audio/wav",
    });
    rmSync(voiceLibrary.pathOf(voice));
    const err = await service.speak(model, { text: "hi", voice: voice.id }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/missing/);
    expect(calls).toHaveLength(0);
  });

  test("an unknown voice id falls back to plain voice validation", async () => {
    const { service, calls } = makeSetup();
    const err = await service.speak(model, { text: "hi", voice: "no-such-id" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toMatch(/Unknown voice 'no-such-id'/);
    expect(calls).toHaveLength(0);
  });

  test("plain voices still work with a voice library wired in", async () => {
    const { service, calls } = makeSetup();
    await service.speak(model, { text: "hi", voice: "af_heart" });
    expect(calls[0].voice).toBe("af_heart");
    expect(calls[0].speakerFile).toBe(null);
  });
});

describe("createTtsService readiness pre-flight (docs/decisions.md #5)", () => {
  const model = {
    id: "dummy",
    modelPath: "/fake.gguf",
    mmprojPath: null,
    lang: null,
    args: [],
    voices: ["af_heart", "bf_emma"],
    defaultVoice: "af_heart",
  };

  /** Writes a real non-empty file into a temp dir; returns its path. */
  function realFile(name) {
    const dir = mkdtempSync(join(tmpdir(), "tts-preflight-"));
    const path = join(dir, name);
    writeFileSync(path, new Uint8Array(16));
    return path;
  }

  function missingPath(name) {
    return join(mkdtempSync(join(tmpdir(), "tts-preflight-")), name);
  }

  function makeService(config) {
    const calls = [];
    const runner = {
      run: async (args) => {
        calls.push(args);
        return { bytes: new TextEncoder().encode("RIFF"), contentType: "audio/wav" };
      },
    };
    const audioLibrary = { save: (record) => ({ id: "rec-1", ...record }) };
    const service = createTtsService({ runner, audioLibrary, config });
    return { service, calls };
  }

  const readyModel = (overrides = {}) => ({
    ...model,
    modelPath: realFile("k.gguf"),
    ...overrides,
  });

  test("passes through to the runner when binary and model files exist", async () => {
    const config = { llamaTtsPath: realFile("llama-tts") };
    const { service, calls } = makeService(config);
    await service.speak(readyModel(), { text: "hi" });
    expect(calls).toHaveLength(1);
  });

  test("missing binary fails with a descriptive 503 before spawning", async () => {
    const config = { llamaTtsPath: missingPath("llama-tts") };
    const { service, calls } = makeService(config);
    const err = await service.speak(readyModel(), { text: "hi" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(503);
    expect(err.message).toContain(config.llamaTtsPath);
    expect(calls).toHaveLength(0);
  });

  test("missing model file fails with paths + download command + config hint", async () => {
    const config = { llamaTtsPath: realFile("llama-tts") };
    const { service, calls } = makeService(config);
    const missing = missingPath("k.gguf");
    const err = await service
      .speak(
        readyModel({ modelPath: missing, downloadCommand: "llama serve -hf ggml-org/chatterbox-GGUF:Q8_0" }),
        { text: "hi" }
      )
      .catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(503);
    expect(err.message).toContain(missing);
    expect(err.message).toContain("llama serve -hf ggml-org/chatterbox-GGUF:Q8_0");
    expect(err.message).toMatch(/check the model paths in the config/);
    expect(calls).toHaveLength(0);
  });

  test("missing mmproj file is reported too", async () => {
    const config = { llamaTtsPath: realFile("llama-tts") };
    const { service } = makeService(config);
    const missingMmproj = missingPath("mmproj.gguf");
    const err = await service
      .speak(readyModel({ mmprojPath: missingMmproj }), { text: "hi" })
      .catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(503);
    expect(err.message).toContain("mmproj");
    expect(err.message).toContain(missingMmproj);
  });

  test("a 0-byte file counts as missing (HF cache stub)", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tts-preflight-"));
    const stub = join(dir, "stub.gguf");
    writeFileSync(stub, new Uint8Array(0));
    const config = { llamaTtsPath: realFile("llama-tts") };
    const { service } = makeService(config);
    const err = await service.speak(readyModel({ modelPath: stub }), { text: "hi" }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(503);
  });

  test("without config there is no pre-flight (listing/other callers keep working)", async () => {
    const { service, calls } = makeService(null);
    await service.speak(model, { text: "hi" }); // fake paths, no config
    expect(calls).toHaveLength(1);
  });
});