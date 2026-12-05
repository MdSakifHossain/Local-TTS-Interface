// Owns every llama-server child process. This is the only module allowed
// to spawn or kill processes.
//
// Lifecycle per model:  stopped -> starting -> running -> stopping -> stopped
// A crash while starting/running moves the model to "failed".
//
// Reliability guarantees:
//   - Double-start is impossible (in-flight promise guard).
//   - stdout/stderr are piped to per-model log files, so crashes remain
//     diagnosable after the process is gone.
//   - Readiness is confirmed by polling the server's /health endpoint,
//     not by assuming a spawned process is usable.
//   - Stop sends SIGTERM, then escalates to SIGKILL after a grace period.
//   - Unexpected exits are observed via onExit and never pass silently.

import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { buildLlamaServerArgs } from "../models/llama-server.js";

export const STATE = {
  STOPPED: "stopped",
  STARTING: "starting",
  RUNNING: "running",
  STOPPING: "stopping",
  FAILED: "failed",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export class ProcessManager {
  #registry;
  #config;
  #logger;
  #buildCommand;
  #logsDir;
  #startupTimeoutMs;
  #shutdownGraceMs;
  #pollIntervalMs;
  #fetchImpl;

  // id -> { state, pid, exitCode, signalCode, startedAt, process, error }
  #statuses = new Map();
  // id -> promise guarding concurrent start/stop of the same model
  #inFlight = new Map();

  constructor({
    registry,
    config,
    logger,
    logsDir,
    buildCommand = buildLlamaServerArgs,
    startupTimeoutMs = 90_000,
    shutdownGraceMs = 5_000,
    pollIntervalMs = 500,
    fetchImpl = globalThis.fetch,
  }) {
    this.#registry = registry;
    this.#config = config;
    this.#logger = logger;
    this.#buildCommand = buildCommand;
    this.#logsDir = logsDir;
    this.#startupTimeoutMs = startupTimeoutMs;
    this.#shutdownGraceMs = shutdownGraceMs;
    this.#pollIntervalMs = pollIntervalMs;
    this.#fetchImpl = fetchImpl;

    for (const model of registry.list()) {
      this.#statuses.set(model.id, {
        state: STATE.STOPPED,
        pid: null,
        exitCode: null,
        signalCode: null,
        startedAt: null,
        process: null,
        error: null,
      });
    }
  }

  /** Public, serializable view of a model's process state. */
  getStatus(id) {
    const status = this.#statuses.get(id);
    if (!status) throw new Error(`Unknown model id: ${id}`);
    return {
      state: status.state,
      pid: status.pid,
      exitCode: status.exitCode,
      signalCode: status.signalCode,
      startedAt: status.startedAt,
      error: status.error,
    };
  }

  async start(id) {
    const model = this.#registry.get(id); // throws on unknown id
    const existing = this.#inFlight.get(id);
    if (existing) return existing; // double-start guard

    const promise = this.#start(model);
    this.#inFlight.set(id, promise);
    try {
      return await promise;
    } finally {
      this.#inFlight.delete(id);
    }
  }

  async #start(model) {
    const status = this.#statuses.get(model.id);
    if (status.state === STATE.STARTING || status.state === STATE.RUNNING || status.state === STATE.STOPPING) {
      throw new Error(`Model ${model.id} is already ${status.state}`);
    }

    const command = this.#buildCommand(model, this.#config);
    mkdirSync(this.#logsDir, { recursive: true });
    const logPath = join(this.#logsDir, `${model.id}.log`);

    this.#logger.info(`Starting model ${model.id}`, command);
    status.state = STATE.STARTING;
    status.error = null;
    status.exitCode = null;
    status.signalCode = null;
    status.startedAt = new Date().toISOString();

    let proc;
    try {
      proc = Bun.spawn(command, {
        stdout: "pipe",
        stderr: "pipe",
        onExit: (p, exitCode, signalCode, error) => this.#handleExit(model.id, p, exitCode, signalCode, error),
      });
    } catch (err) {
      status.state = STATE.FAILED;
      status.error = `Spawn failed: ${err.message}`;
      this.#logger.error(`Spawn failed for ${model.id}:`, err);
      throw err;
    }

    status.process = proc;
    status.pid = proc.pid;
    this.#pipeToLog(proc, logPath, model.id);

    try {
      await this.#waitForHealthy(model, proc, logPath);
    } catch (err) {
      // Readiness failed: make sure nothing is left behind.
      await this.#terminate(proc);
      status.state = STATE.FAILED;
      status.error = err.message;
      status.pid = null;
      status.process = null;
      throw err;
    }

    status.state = STATE.RUNNING;
    this.#logger.info(`Model ${model.id} is running (pid ${status.pid})`);
    return this.getStatus(model.id);
  }

  #pipeToLog(proc, logPath, modelId) {
    const writer = Bun.file(logPath).writer();
    // Serialize writes so stdout and stderr pumps cannot interleave
    // partial chunks. Pump errors only mean logging stopped; the
    // process lifecycle is unaffected.
    let writeChain = Promise.resolve();
    const pumps = [proc.stdout, proc.stderr]
      .filter(Boolean)
      .map(async (stream) => {
        try {
          for await (const chunk of stream) {
            writeChain = writeChain.then(() => writer.write(chunk));
          }
        } catch (err) {
          this.#logger.debug(`Log pump for ${modelId} ended: ${err.message}`);
        }
      });
    Promise.all(pumps)
      .then(() => writeChain)
      .then(() => writer.end())
      .catch(() => {});
    this.#logger.debug(`Logging output of ${modelId} to ${logPath}`);
  }

  async #waitForHealthy(model, proc, logPath) {
    const url = `http://127.0.0.1:${model.port}/health`;
    const deadline = Date.now() + this.#startupTimeoutMs;

    while (Date.now() < deadline) {
      if (proc.exitCode !== null) {
        throw new Error(
          `Model ${model.id} exited during startup (code ${proc.exitCode}). See ${logPath}`
        );
      }
      try {
        const res = await this.#fetchImpl(url, { signal: AbortSignal.timeout(2_000) });
        if (res.ok) return;
      } catch {
        // Server not up yet; keep polling.
      }
      await sleep(this.#pollIntervalMs);
    }

    throw new Error(
      `Model ${model.id} did not become healthy within ${this.#startupTimeoutMs}ms. See ${logPath}`
    );
  }

  async #handleExit(id, exitedProc, exitCode, signalCode, error) {
    const status = this.#statuses.get(id);
    if (!status) return;
    // Ignore stale exits from an older process instance (e.g. the previous
    // run's SIGTERM landing after a restart already spawned a new process).
    if (status.process && status.process !== exitedProc) return;
    status.exitCode = exitCode;
    status.signalCode = signalCode;
    if (error) status.error = error.message;

    // Exits we initiated (stopping) are finalized by stop(). Anything
    // else while we expected the process to be alive is a crash.
    if (status.state === STATE.STARTING || status.state === STATE.RUNNING) {
      status.state = STATE.FAILED;
      status.pid = null;
      status.process = null;
      const reason = exitCode !== null ? `exit code ${exitCode}` : `signal ${signalCode}`;
      status.error = `Process crashed (${reason})`;
      this.#logger.error(`Model ${id} crashed (${reason})`);
    }
  }

  async stop(id) {
    const model = this.#registry.get(id); // throws on unknown id
    const existing = this.#inFlight.get(id);
    if (existing) return existing;

    const promise = this.#stop(model);
    this.#inFlight.set(id, promise);
    try {
      return await promise;
    } finally {
      this.#inFlight.delete(id);
    }
  }

  async #stop(model) {
    const status = this.#statuses.get(model.id);
    if (status.state === STATE.STOPPED || status.state === STATE.FAILED) {
      status.pid = null;
      status.process = null;
      return this.getStatus(model.id);
    }

    this.#logger.info(`Stopping model ${model.id}`);
    status.state = STATE.STOPPING;
    const proc = status.process;
    if (proc) {
      await this.#terminate(proc);
    }
    status.state = STATE.STOPPED;
    status.pid = null;
    status.process = null;
    return this.getStatus(model.id);
  }

  /** SIGTERM, then SIGKILL if the process ignores it. */
  async #terminate(proc) {
    if (proc.exitCode !== null || proc.killed) return;
    proc.kill("SIGTERM");
    const grace = sleep(this.#shutdownGraceMs).then(() => null);
    const winner = await Promise.race([proc.exited.then(() => "exited"), grace]);
    if (winner === null && proc.exitCode === null && !proc.killed) {
      this.#logger.warn("Process ignored SIGTERM, sending SIGKILL");
      proc.kill("SIGKILL");
      await proc.exited;
    }
  }

  /** Stop every model that is not already stopped. Used on shutdown. */
  async stopAll() {
    const ids = this.#registry.list().filter((m) => {
      const state = this.#statuses.get(m.id).state;
      return state !== STATE.STOPPED && state !== STATE.FAILED;
    });
    await Promise.all(ids.map((m) => this.stop(m.id)));
  }
}