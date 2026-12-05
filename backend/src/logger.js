// Minimal leveled logger. No dependencies, no configuration files:
// set LOG_LEVEL=debug|info|warn|error to change verbosity (default: info).

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

const envLevel = process.env.LOG_LEVEL?.toLowerCase();
const threshold = LEVELS[envLevel] ?? LEVELS.info;

function emit(level, scope, args) {
  if (LEVELS[level] < threshold) return;
  const timestamp = new Date().toISOString();
  const prefix = `[${timestamp}] ${level.toUpperCase().padEnd(5)} (${scope})`;
  const sink = level === "error" ? console.error : level === "warn" ? console.warn : console.log;
  sink(prefix, ...args);
}

export function createLogger(scope) {
  return {
    debug: (...args) => emit("debug", scope, args),
    info: (...args) => emit("info", scope, args),
    warn: (...args) => emit("warn", scope, args),
    error: (...args) => emit("error", scope, args),
  };
}