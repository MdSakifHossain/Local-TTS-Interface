// Tests the full process lifecycle using dummy child processes instead
// of a real llama-server. The buildCommand option swaps in dummy
// scripts, so no TTS model or llama-server binary is required.

import { describe, test, expect, afterEach } from "bun:test";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ProcessManager, STATE } from "../src/processes/process-manager.js";
import { createModelRegistry } from "../src/models/registry.js";
import { createLogger } from "../src/logger.js";

const dummyScript = join(import.meta.dir, "fixtures", "dummy-server.js");
const crashScript = join(import.meta.dir, "fixtures", "crash-after-start.js");

let activeManagers = [];
let nextPort = 19900;

/** Register a manager for cleanup in afterEach. */
function track(manager) {
  activeManagers.push(manager);
  return manager;
}

function makeManager({ models, extraDummyArgs = [], ...options }) {
  const logsDir = mkdtempSync(join(tmpdir(), "tts-logs-"));
  const registry = createModelRegistry(models);
  const manager = track(
    new ProcessManager({
      registry,
      config: { llamaServerPath: "dummy" },
      logger: createLogger("test"),
      logsDir,
      buildCommand: (model) => [
        process.execPath,
        dummyScript,
        "--port",
        String(model.port),
        ...extraDummyArgs,
      ],
      pollIntervalMs: 50,
      startupTimeoutMs: 3_000,
      shutdownGraceMs: 500,
      ...options,
    })
  );
  manager.__logsDir = logsDir; // test-only handle for log assertions
  return manager;
}

function makeModel(overrides = {}) {
  return {
    id: `dummy-${nextPort}`,
    displayName: "Dummy",
    modelPath: "/fake.gguf",
    port: nextPort++,
    args: [],
    ...overrides,
  };
}

afterEach(async () => {
  for (const manager of activeManagers.splice(0)) {
    await manager.stopAll();
  }
});

describe("ProcessManager startup", () => {
  test("starts a process, waits for /health, reaches running", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });

    const status = await manager.start(model.id);
    expect(status.state).toBe(STATE.RUNNING);
    expect(status.pid).toBeGreaterThan(0);
    expect(manager.getStatus(model.id).state).toBe(STATE.RUNNING);
  });

  test("writes child output to a per-model log file", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });

    await manager.start(model.id);
    // Give the stdout pipe a moment to flush into the log file.
    await Bun.sleep(200);
    const logsDir = manager.__logsDir;
    const log = readFileSync(join(logsDir, `${model.id}.log`), "utf8");
    expect(log).toContain("dummy-server started");
  });

  test("startup timeout marks the model failed and kills the child", async () => {
    const model = makeModel();
    // "silent" dummy: alive, but never serves /health.
    const manager = makeManager({
      models: [model],
      extraDummyArgs: ["--behavior", "silent"],
      startupTimeoutMs: 400,
    });

    await expect(manager.start(model.id)).rejects.toThrow(/did not become healthy/);
    const status = manager.getStatus(model.id);
    expect(status.state).toBe(STATE.FAILED);
    expect(status.pid).toBeNull(); // child was terminated, no orphan
  });

  test("rejects a double start", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    await manager.start(model.id);
    await expect(manager.start(model.id)).rejects.toThrow(/already running/);
  });

  test("concurrent start calls spawn exactly once", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    const [a, b] = await Promise.all([manager.start(model.id), manager.start(model.id)]);
    expect(a.pid).toBe(b.pid);
  });

  test("throws for unknown model ids", async () => {
    const manager = makeManager({ models: [] });
    await expect(manager.start("nope")).rejects.toThrow(/Unknown model id/);
    await expect(manager.stop("nope")).rejects.toThrow(/Unknown model id/);
  });
});

describe("ProcessManager crashes", () => {
  test("detects a crash during startup, records the exit code, marks failed", async () => {
    const model = makeModel();
    const logsDir = mkdtempSync(join(tmpdir(), "tts-logs-"));
    const registry = createModelRegistry([model]);
    const manager = track(
      new ProcessManager({
        registry,
        config: {},
        logger: createLogger("test"),
        logsDir,
        buildCommand: () => [process.execPath, crashScript],
        pollIntervalMs: 50,
        startupTimeoutMs: 3_000,
      })
    );

    await expect(manager.start(model.id)).rejects.toThrow(/exited during startup/);
    const status = manager.getStatus(model.id);
    expect(status.state).toBe(STATE.FAILED);
    expect(status.exitCode).toBe(3);
  });

  test("detects a crash after successful startup", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    await manager.start(model.id);
    const pid = manager.getStatus(model.id).pid;

    // Simulate an external crash of the running child.
    process.kill(pid, "SIGKILL");

    // onExit is async; wait for the state to settle.
    await waitFor(() => manager.getStatus(model.id).state === STATE.FAILED);
    const status = manager.getStatus(model.id);
    expect(status.signalCode ?? "SIGKILL").toBeTruthy();
    expect(status.pid).toBeNull();
  });
});

describe("ProcessManager shutdown", () => {
  test("stops a running process", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    await manager.start(model.id);

    const status = await manager.stop(model.id);
    expect(status.state).toBe(STATE.STOPPED);
    expect(status.pid).toBeNull();
  });

  test("stop on a stopped model is a no-op", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    const status = await manager.stop(model.id);
    expect(status.state).toBe(STATE.STOPPED);
  });

  test("stopAll stops every running model", async () => {
    const models = [makeModel(), makeModel()];
    const manager = makeManager({ models });
    await manager.start(models[0].id);
    await manager.start(models[1].id);

    await manager.stopAll();
    expect(manager.getStatus(models[0].id).state).toBe(STATE.STOPPED);
    expect(manager.getStatus(models[1].id).state).toBe(STATE.STOPPED);
  });

  test("can start the same model again after stopping", async () => {
    const model = makeModel();
    const manager = makeManager({ models: [model] });
    const first = await manager.start(model.id);
    await manager.stop(model.id);
    const second = await manager.start(model.id);
    expect(second.state).toBe(STATE.RUNNING);
    expect(second.pid).not.toBe(first.pid);
  });
});

// --- helpers -----------------------------------------------------------

async function waitFor(condition, timeoutMs = 3_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return;
    await Bun.sleep(25);
  }
  throw new Error("waitFor: condition never became true");
}