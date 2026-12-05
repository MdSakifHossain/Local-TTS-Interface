import { describe, test, expect } from "bun:test";
import { createModelRegistry } from "../src/models/registry.js";

const models = [
  { id: "a", displayName: "A", modelPath: "/a.gguf", port: 9940, args: [] },
  { id: "b", displayName: "B", modelPath: "/b.gguf", port: 9941, args: [] },
];

describe("createModelRegistry", () => {
  test("lists models in config order", () => {
    expect(createModelRegistry(models).list().map((m) => m.id)).toEqual(["a", "b"]);
  });

  test("gets a model by id", () => {
    expect(createModelRegistry(models).get("b").displayName).toBe("B");
  });

  test("throws for unknown ids", () => {
    expect(() => createModelRegistry(models).get("nope")).toThrow(/Unknown model id/);
  });

  test("has() reports membership", () => {
    const registry = createModelRegistry(models);
    expect(registry.has("a")).toBe(true);
    expect(registry.has("nope")).toBe(false);
  });
});