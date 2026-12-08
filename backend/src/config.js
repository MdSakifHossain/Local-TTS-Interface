// Loads and validates the backend configuration (config/models.json).
// Fail fast: an invalid config throws immediately with a clear message
// instead of causing mysterious failures at spawn time.

import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

export const DEFAULT_CONFIG_PATH = join(import.meta.dir, "..", "config", "models.json");

export class ConfigError extends Error {}

function requireString(obj, key, context) {
  const value = obj[key];
  if (typeof value !== "string" || value.trim() === "") {
    throw new ConfigError(`${context}.${key} must be a non-empty string`);
  }
  return value;
}

function validatePositiveInt(value, context, fallback) {
  if (value === undefined) return fallback;
  if (!Number.isInteger(value) || value < 1) {
    throw new ConfigError(`${context} must be an integer >= 1`);
  }
  return value;
}

function validatePort(value, context) {
  if (!Number.isInteger(value) || value < 1 || value > 65535) {
    throw new ConfigError(`${context}.port must be an integer between 1 and 65535`);
  }
  return value;
}

// Expand a leading "~" so users can write ~/models/foo.gguf in config.
function expandHome(path) {
  if (path === "~") return homedir();
  if (path.startsWith("~/")) return join(homedir(), path.slice(2));
  return path;
}

/**
 * Validate a parsed config object and return a normalized copy.
 * Throws ConfigError on the first problem found.
 */
export function validateConfig(raw) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ConfigError("Config must be a JSON object");
  }

  const llamaServerPath = expandHome(requireString(raw, "llamaServerPath", "config"));

  if (!Array.isArray(raw.models) || raw.models.length === 0) {
    throw new ConfigError("config.models must be a non-empty array");
  }

  const seenIds = new Set();
  const seenPorts = new Set();
  const models = raw.models.map((model, index) => {
    const context = `config.models[${index}]`;
    if (typeof model !== "object" || model === null) {
      throw new ConfigError(`${context} must be an object`);
    }

    const id = requireString(model, "id", context);
    if (seenIds.has(id)) throw new ConfigError(`Duplicate model id: ${id}`);
    seenIds.add(id);

    const port = validatePort(model.port, context);
    if (seenPorts.has(port)) throw new ConfigError(`Duplicate model port: ${port}`);
    seenPorts.add(port);

    // args must be an array of strings. A plain string is rejected on
    // purpose: process spawning only ever accepts argv arrays, never
    // shell command strings.
    if (model.args !== undefined) {
      if (!Array.isArray(model.args) || model.args.some((a) => typeof a !== "string")) {
        throw new ConfigError(
          `${context}.args must be an array of strings (shell command strings are not allowed)`
        );
      }
    }

    // Optional voice metadata for UIs: the list of voices the model
    // ships and the voice used when a request does not specify one.
    if (model.voices !== undefined) {
      if (!Array.isArray(model.voices) || model.voices.some((v) => typeof v !== "string")) {
        throw new ConfigError(`${context}.voices must be an array of strings`);
      }
    }
    if (model.defaultVoice !== undefined && typeof model.defaultVoice !== "string") {
      throw new ConfigError(`${context}.defaultVoice must be a string`);
    }

    return {
      id,
      displayName: typeof model.displayName === "string" ? model.displayName : id,
      modelPath: expandHome(requireString(model, "modelPath", context)),
      port,
      args: model.args ?? [],
      voices: model.voices ?? [],
      defaultVoice: model.defaultVoice ?? null,
    };
  });

  const server = raw.server ?? {};
  const processSettings = raw.process ?? {};

  return {
    llamaServerPath,
    models,
    server: {
      host: typeof server.host === "string" ? server.host : "127.0.0.1",
      port: server.port === undefined ? 3100 : validatePort(server.port, "config.server"),
    },
    logsDir: expandHome(typeof raw.logsDir === "string" ? raw.logsDir : "logs"),
    audioDir: expandHome(typeof raw.audioDir === "string" ? raw.audioDir : "audio"),
    tts: {
      timeoutMs: raw.tts?.timeoutMs === undefined ? 120_000 : Number(raw.tts.timeoutMs),
      titleMaxChars: validatePositiveInt(raw.tts?.titleMaxChars, "config.tts", 30),
    },
    process: {
      startupTimeoutMs:
        processSettings.startupTimeoutMs === undefined
          ? 90_000
          : Number(processSettings.startupTimeoutMs),
      shutdownGraceMs:
        processSettings.shutdownGraceMs === undefined ? 5_000 : Number(processSettings.shutdownGraceMs),
    },
  };
}

/**
 * Read and validate the config file at `path`.
 */
export function loadConfig(path = DEFAULT_CONFIG_PATH) {
  if (!existsSync(path)) {
    throw new ConfigError(
      `Config file not found: ${path}\nCopy config/models.example.json to config/models.json and edit it.`
    );
  }

  let raw;
  try {
    raw = JSON.parse(readFileSync(path, "utf8"));
  } catch (err) {
    throw new ConfigError(`Failed to parse ${path}: ${err.message}`);
  }

  return validateConfig(raw);
}