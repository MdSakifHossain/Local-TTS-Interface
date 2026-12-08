import { describe, test, expect } from "bun:test";
import { titleFromText } from "../src/tts/service.js";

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