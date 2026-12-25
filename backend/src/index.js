// Composition root: load config, build services, start the HTTP server,
// and shut everything down cleanly on SIGINT/SIGTERM.

import { copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { createLogger } from "./logger.js";
import { loadConfig, DEFAULT_CONFIG_PATH, ConfigError } from "./config.js";
import { createModelRegistry } from "./models/registry.js";
import { checkBinary, checkModel } from "./models/availability.js";
import { createRunner } from "./processes/runner.js";
import { createAudioLibrary } from "./audio/library.js";
import { createVoiceLibrary } from "./voices/library.js";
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

// Readiness warning (docs/decisions.md "Readiness checks" #4): report
// missing binary/model files at startup, but never refuse to serve —
// availability is re-checked per request, so downloads landing later
// are picked up without a restart.
{
  const binary = checkBinary(config);
  if (!binary.exists) {
    logger.warn(`llama-tts binary not found at ${binary.path}`);
  }
  for (const model of registry.list()) {
    for (const m of checkModel(model).missing) {
      logger.warn(`Model '${model.id}': missing ${m.kind} file at ${m.path}`);
    }
  }
}

const audioLibrary = createAudioLibrary({
  dir: join(import.meta.dir, "..", config.audioDir),
});

const voiceLibrary = createVoiceLibrary({
  dir: join(import.meta.dir, "..", config.voicesDir),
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
  voiceLibrary, // resolves voice-library ids to cloned mode (--tts-speaker-file)
  titleMaxChars: config.tts.titleMaxChars,
  config, // enables the speak pre-flight (docs/decisions.md "Readiness checks" #5)
});

const server = createServer({
  routes: createRoutes({ registry, runner, ttsService, audioLibrary, voiceLibrary, config }),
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