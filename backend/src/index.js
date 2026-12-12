// Composition root: load config, build services, start the HTTP server,
// and shut everything down cleanly on SIGINT/SIGTERM.

import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createLogger } from "./logger.js";
import { loadConfig, DEFAULT_CONFIG_PATH, ConfigError } from "./config.js";
import { createModelRegistry } from "./models/registry.js";
import { ProcessManager } from "./processes/process-manager.js";
import { createRunner } from "./processes/runner.js";
import { createAudioLibrary } from "./audio/library.js";
import { createTtsService } from "./tts/service.js";
import { createRoutes } from "./http/routes.js";
import { createServer } from "./http/server.js";

const logger = createLogger("main");

// First run: give the user a starting config instead of a hard error.
const examplePath = join(import.meta.dir, "..", "config", "models.example.json");
if (!existsSync(DEFAULT_CONFIG_PATH) && existsSync(examplePath)) {
  copyFileSync(examplePath, DEFAULT_CONFIG_PATH);
  logger.warn(`Created ${DEFAULT_CONFIG_PATH} from the example. Edit it before loading models.`);
}

let config;
try {
  config = loadConfig();
} catch (err) {
  if (err instanceof ConfigError) {
    logger.error(err.message);
    process.exit(1);
  }
  throw err;
}

const registry = createModelRegistry(config.models);

const processManager = new ProcessManager({
  registry,
  config,
  logger: createLogger("processes"),
  logsDir: join(import.meta.dir, "..", config.logsDir),
  startupTimeoutMs: config.process.startupTimeoutMs,
  shutdownGraceMs: config.process.shutdownGraceMs,
});

const audioLibrary = createAudioLibrary({
  dir: join(import.meta.dir, "..", config.audioDir),
});

// One-shot llama-tts runner: global FIFO queue, exactly one generation
// at a time. The old ProcessManager stays wired only for the legacy
// start/stop routes until TODO.md A5 removes them.
const runner = createRunner({
  config,
  logger: createLogger("runner"),
  timeoutMs: config.tts.timeoutMs,
  shutdownGraceMs: config.process.shutdownGraceMs,
});

const ttsService = createTtsService({
  runner,
  audioLibrary,
  titleMaxChars: config.tts.titleMaxChars,
});

const server = createServer({
  routes: createRoutes({ registry, processManager, ttsService, audioLibrary }),
  host: config.server.host,
  port: config.server.port,
  logger: createLogger("http"),
});

logger.info(`Backend listening on http://${server.hostname}:${server.port}`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    logger.info(`Received ${signal}, shutting down`);
    try {
      await processManager.stopAll();
      server.stop();
      process.exit(0);
    } catch (err) {
      logger.error("Shutdown failed:", err);
      process.exit(1);
    }
  });
}