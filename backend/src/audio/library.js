// Store for generated audio files. Files live in one directory with an
// index.json sidecar so the library survives backend restarts.
// IDs are random (never derived from user input); filenames are
// sanitized, so nothing here can escape the audio directory.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { ApiError } from "../errors.js";

const INDEX_FILE = "index.json";

function timestampSlug(isoString) {
  return isoString.replace(/[:.]/g, "-").slice(0, 19);
}

function safeNamePart(value) {
  // Allow only characters that are unambiguous in filenames.
  return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Create (or reopen) the audio library rooted at `dir`.
 */
export function createAudioLibrary({ dir }) {
  mkdirSync(dir, { recursive: true });
  const indexPath = join(dir, INDEX_FILE);

  /** id -> record */
  const records = new Map();
  if (existsSync(indexPath)) {
    try {
      const stored = JSON.parse(readFileSync(indexPath, "utf8"));
      for (const record of stored) records.set(record.id, record);
    } catch (err) {
      // Corrupt index must not be silently ignored.
      throw new Error(`Audio library index is corrupt (${indexPath}): ${err.message}`);
    }
  }

  function persistIndex() {
    writeFileSync(indexPath, JSON.stringify([...records.values()], null, 2));
  }

  return {
    /**
     * Save audio bytes as a new library entry.
     * Returns the record: { id, modelId, voice, title, text, filename, bytes, contentType, createdAt, url, command }.
     */
    save({ modelId, bytes, contentType = "audio/wav", voice = null, title = null, text = null, command = null }) {
      const createdAt = new Date().toISOString();
      const id = `${timestampSlug(createdAt)}-${randomBytes(4).toString("hex")}`;
      const filename = `${safeNamePart(modelId)}-${safeNamePart(id)}.wav`;
      const path = join(dir, filename);

      writeFileSync(path, bytes);
      const record = {
        id,
        modelId,
        voice,
        title,
        text,
        filename,
        bytes: bytes.byteLength,
        contentType,
        createdAt,
        url: `/api/audio/${id}`,
        command,
      };
      records.set(id, record);
      persistIndex();
      return record;
    },

    /** All records, newest first. */
    list() {
      return [...records.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },

    /** Look up a record by id. Throws 404 ApiError if unknown. */
    get(id) {
      const record = records.get(id);
      if (!record) throw new ApiError(`Unknown audio id: ${id}`, 404);
      return record;
    },

    /** Absolute filesystem path of a record's file (for serving). */
    pathOf(record) {
      return join(dir, record.filename);
    },

    /** Delete a record and its file. */
    remove(id) {
      const record = this.get(id);
      rmSync(this.pathOf(record), { force: true });
      records.delete(id);
      persistIndex();
      return record;
    },

    /** Delete every record and its file. Returns the list that was cleared. */
    clear() {
      for (const record of records.values()) {
        rmSync(this.pathOf(record), { force: true });
      }
      records.clear();
      persistIndex();
      return [];
    },
  };
}