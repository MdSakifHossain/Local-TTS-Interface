import { describe, test, expect } from "bun:test";
import { titleFromText, createTtsService } from "../src/tts/service.js";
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