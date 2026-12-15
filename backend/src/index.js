// Composition root: load config, build services, start the HTTP server,
// and shut everything down cleanly on SIGINT/SIGTERM.

import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createLogger } from "./logger.js";
import { loadConfig, DEFAULT_CONFIG_PATH, ConfigError } from "./config.js";
import { createModelRegistry } from "./models/registry.js";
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

const audioLibrary = createAudioLibrary({
  dir: join(import.meta.dir, "..", config.audioDir),
});

// One-shot llama-tts runner: global FIFO queue, exactly one generation
// at a time. There is no persistent model process anymore.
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
  routes: createRoutes({ registry, runner, ttsService, audioLibrary, config }),
  host: config.server.host,
  port: config.server.port,
  logger: createLogger("http"),
});

logger.info(`Backend listening on http://${server.hostname}:${server.port}`);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    // One-shot generations are child processes that write a WAV and exit
    // on their own; there are no persistent model processes to stop.
    logger.info(`Received ${signal}, shutting down`);
    server.stop();
    process.exit(0);
  });
}