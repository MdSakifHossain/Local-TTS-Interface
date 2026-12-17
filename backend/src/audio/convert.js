// On-demand WAV → MP3 conversion for the audio download endpoint.
// Nothing is stored: we convert per request and return the bytes in
// the same response (library stays WAV-only). ffmpeg is located per
// request by scanning PATH — no caching, so installing it mid-session
// just works. Detection is plain fs stats; the binary is never
// executed for detection.

import { statSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { ApiError } from "../errors.js";

// Linux-only hint (user-confirmed; this machine is Arch).
const FFMPEG_MISSING_HINT =
  "ffmpeg not found on this machine — MP3 download needs it. " +
  "Install with `sudo pacman -S ffmpeg`, then retry.";

/** True when `path` is a regular file, larger than 0 bytes, and executable. */
function isExecutableFile(path) {
  try {
    const st = statSync(path);
    return st.isFile() && st.size > 0 && (st.mode & 0o111) !== 0;
  } catch {
    return false;
  }
}

/** Scan `process.env.PATH` dirs for an executable `ffmpeg`. Returns its
 * path or null. Per request, no caching (matches the readiness-check
 * rule in availability.js: "missing = not exists or 0 bytes"). */
export function findFfmpeg() {
  for (const dir of (process.env.PATH ?? "").split(":")) {
    if (!dir) continue;
    const candidate = join(dir, "ffmpeg");
    if (isExecutableFile(candidate)) return candidate;
  }
  return null;
}

/**
 * Convert a WAV file to MP3 bytes in memory (clips are tiny).
 * Throws ApiError 503 when ffmpeg is missing, 500 when conversion fails.
 */
export async function toMp3(wavPath) {
  const ffmpeg = findFfmpeg();
  if (!ffmpeg) throw new ApiError(FFMPEG_MISSING_HINT, 503);

  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, [
      "-hide_banner",
      "-loglevel", "error",
      "-i", wavPath,
      "-codec:a", "libmp3lame",
      "-q:a", "4",
      "-f", "mp3",
      "pipe:1",
    ]);

    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));

    child.on("error", (err) => {
      // Spawn failure (e.g. ENOENT if the binary vanished after the scan).
      if (err.code === "ENOENT") reject(new ApiError(FFMPEG_MISSING_HINT, 503));
      else reject(new ApiError(`ffmpeg spawn failed: ${err.message}`, 500));
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve(Buffer.concat(stdout));
        return;
      }
      const tail = Buffer.concat(stderr)
        .toString("utf8")
        .trim()
        .split("\n")
        .slice(-3)
        .join("\n");
      reject(
        new ApiError(
          `ffmpeg MP3 conversion failed (exit ${code})${tail ? `: ${tail}` : ""}`,
          500,
        ),
      );
    });
  });
}