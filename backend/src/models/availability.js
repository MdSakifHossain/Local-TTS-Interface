// Readiness detection: whether the `llama-tts` binary and each model's
// files actually exist on disk (docs/decisions.md "Readiness checks").
//
// Re-checked on every call — plain fs stats, no caching, no startup
// snapshot — so downloads landing mid-session are picked up immediately.
// "Missing" = not exists or 0 bytes (HF cache stubs). The binary is never
// executed and files are never hashed.

import { statSync } from "node:fs";
import { expandHome } from "../config.js";

/** True when `path` is a regular file with more than 0 bytes. */
function isUsableFile(path) {
  try {
    const st = statSync(expandHome(path));
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}

/** Global llama-tts binary availability: `{ path, exists }`. */
export function checkBinary(config) {
  return { path: config.llamaTtsPath, exists: isUsableFile(config.llamaTtsPath) };
}

/**
 * One model's file availability. Returns `{ available, missing }`, where
 * `missing` lists the absent files as `{ kind: "model" | "mmproj", path }`
 * (model file first, then mmproj).
 */
export function checkModel(model) {
  const missing = [];
  if (!isUsableFile(model.modelPath)) {
    missing.push({ kind: "model", path: model.modelPath });
  }
  if (model.mmprojPath && !isUsableFile(model.mmprojPath)) {
    missing.push({ kind: "mmproj", path: model.mmprojPath });
  }
  return { available: missing.length === 0, missing };
}