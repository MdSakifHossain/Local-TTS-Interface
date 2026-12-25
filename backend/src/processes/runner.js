// One-shot llama-tts runner. Every generation spawns `llama-tts`, which
// loads the model, synthesizes, writes a WAV, and exits — there is no
// persistent model process anymore.
//
// A global FIFO queue guarantees exactly one generation at a time;
// requests wait their turn (unbounded queue, per docs/decisions.md).
//
// Reliability:
//   - Timeout -> SIGTERM, then SIGKILL after a grace period.
//   - Child stdout/stderr are drained (a full pipe buffer would block
//     the child); a capped copy of stderr is kept for diagnostics.
//   - Output goes to a unique temp .wav that is read and then always
//     removed — success, failure, or timeout.

import { readFile, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildLlamaTtsArgs } from "../models/llama-tts.js";
import { ApiError } from "../errors.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function createRunner({
  config,
  logger,
  tmpDir = tmpdir(),
  timeoutMs = 120_000,
  shutdownGraceMs = 5_000,
  buildCommand = buildLlamaTtsArgs,
  env,
}) {
  let chain = Promise.resolve(); // tail of the FIFO queue
  let pending = 0;
  let currentModelId = null; // model being generated right now (null when idle)

  /**
   * Generate speech for `model`. Returns { bytes, contentType, command }.
   * Waits in the global queue until no other generation is running.
   */
  function run({ model, text, voice, lang, speakerFile }) {
    pending++;
    const result = chain.then(() => generate({ model, text, voice, lang, speakerFile }));
    chain = result.then(
      () => {},
      () => {} // a failed generation must not block the queue
    );
    return result.finally(() => pending--);
  }

  /** Wraps one generation with busy-status tracking (see `current`). */
  async function generate({ model, text, voice, lang, speakerFile }) {
    currentModelId = model.id;
    try {
      return await synthesize({ model, text, voice, lang, speakerFile });
    } finally {
      currentModelId = null;
    }
  }

  async function synthesize({ model, text, voice, lang, speakerFile }) {
    const outputPath = join(tmpDir, `tts-${randomUUID()}.wav`);
    const argv = buildCommand(model, text, voice, lang, outputPath, config, speakerFile);
    logger?.info?.(`Generating for model ${model.id}: ${argv.join(" ")}`);

    let proc;
    try {
      proc = Bun.spawn(argv, { stdout: "pipe", stderr: "pipe", ...(env ? { env } : {}) });
    } catch (err) {
      throw new ApiError(`Failed to spawn llama-tts for model ${model.id}: ${err.message}`, 502);
    }

    // Drain both pipes; keep a capped copy of stderr for error messages.
    let stderr = "";
    const drained = Promise.all(
      [proc.stdout, proc.stderr].map(async (stream) => {
        const isStderr = stream === proc.stderr;
        try {
          for await (const chunk of stream) {
            if (isStderr && stderr.length < 8_192) stderr += new TextDecoder().decode(chunk);
          }
        } catch {
          // Pipe closed early; nothing to do.
        }
      })
    );

    if (await waitForExit(proc, timeoutMs)) {
      await terminate(proc);
      await drained;
      await rm(outputPath, { force: true });
      throw new ApiError(`llama-tts for model ${model.id} timed out after ${timeoutMs}ms`, 504);
    }

    const exitCode = await proc.exited;
    await drained;

    try {
      if (exitCode !== 0) {
        const tail = stderr.trim().split("\n").slice(-3).join("\n");
        throw new ApiError(
          `llama-tts for model ${model.id} exited with code ${exitCode}${tail ? `: ${tail}` : ""}`,
          502
        );
      }
      const bytes = new Uint8Array(await readFile(outputPath));
      // Display-only rendering of the spawned argv (same string as the log
      // line above); stored on the record so the UI can show how the audio
      // was generated. Never fed back to a shell.
      return { bytes, contentType: "audio/wav", command: argv.join(" ") };
    } finally {
      await rm(outputPath, { force: true });
    }
  }

  /** SIGTERM, then SIGKILL if the child ignores it. */
  async function terminate(proc) {
    if (proc.exitCode !== null) return;
    proc.kill("SIGTERM");
    const winner = await Promise.race([
      proc.exited.then(() => "exited"),
      sleep(shutdownGraceMs).then(() => null),
    ]);
    if (winner === null && proc.exitCode === null) {
      logger?.warn?.("llama-tts ignored SIGTERM, sending SIGKILL");
      proc.kill("SIGKILL");
      await proc.exited;
    }
  }

  /**
   * Queue introspection for the status endpoints:
   * `pending()` = requests in the pipeline (running + waiting);
   * `current()` = id of the model generating right now, or null.
   */
  return { run, pending: () => pending, current: () => currentModelId };
}

/** Resolves true if the timeout fired first, false once the child exits. */
function waitForExit(proc, timeoutMs) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(true), timeoutMs);
    proc.exited.then(() => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}