// Store for uploaded voice-cloning clips. Files live in one directory with
// an index.json sidecar so the library survives backend restarts. IDs are
// random (never derived from user input); filenames are sanitized, so
// nothing here can escape the voices directory.
//
// Mirrors audio/library.js. Served by the /api/voices routes in
// http/routes.js.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { ApiError } from "../errors.js";

const INDEX_FILE = "index.json";

// Uploads are wav/mp3 only (settled decision, HANDOFF.md); anything else
// is rejected before it ever touches the disk.
const EXTENSION_BY_CONTENT_TYPE = {
  "audio/wav": ".wav",
  "audio/mpeg": ".mp3",
};

function timestampSlug(isoString) {
  return isoString.replace(/[:.]/g, "-").slice(0, 19);
}

function safeNamePart(value) {
  // Allow only characters that are unambiguous in filenames.
  return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Create (or reopen) the voice library rooted at `dir`.
 */
export function createVoiceLibrary({ dir }) {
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
      throw new Error(`Voice library index is corrupt (${indexPath}): ${err.message}`);
    }
  }

  function persistIndex() {
    writeFileSync(indexPath, JSON.stringify([...records.values()], null, 2));
  }

  return {
    /**
     * Save uploaded voice bytes as a new library entry.
     * Returns the record: { id, name, filename, bytes, contentType, createdAt, url }.
     * Throws ApiError 400 for an empty name or unsupported content type,
     * 409 if the name is already taken.
     */
    add({ name, bytes, contentType = "audio/wav" }) {
      const trimmed = String(name).trim();
      if (!trimmed) throw new ApiError("Voice name is required", 400);
      const ext = EXTENSION_BY_CONTENT_TYPE[contentType];
      if (!ext) throw new ApiError(`Unsupported voice file type: ${contentType}`, 400);
      for (const record of records.values()) {
        if (record.name === trimmed) {
          throw new ApiError(`A voice named "${trimmed}" already exists`, 409);
        }
      }

      const createdAt = new Date().toISOString();
      const id = `${timestampSlug(createdAt)}-${randomBytes(4).toString("hex")}`;
      const filename = `${safeNamePart(trimmed)}-${id}${ext}`;
      writeFileSync(join(dir, filename), bytes);

      const record = {
        id,
        name: trimmed,
        filename,
        bytes: bytes.byteLength,
        contentType,
        createdAt,
        url: `/api/voices/${id}/file`,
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
      if (!record) throw new ApiError(`Unknown voice id: ${id}`, 404);
      return record;
    },

    /**
     * Rename a record — display name only. The id and the file on disk
     * are untouched (the filename is a sanitized internal artifact;
     * everything user-facing uses the name).
     * Throws ApiError 400 for an empty name, 404 for unknown id,
     * 409 if another record already has the name.
     */
    rename(id, name) {
      const trimmed = String(name).trim();
      if (!trimmed) throw new ApiError("Voice name is required", 400);
      const record = this.get(id);
      for (const other of records.values()) {
        if (other.id !== id && other.name === trimmed) {
          throw new ApiError(`A voice named "${trimmed}" already exists`, 409);
        }
      }
      record.name = trimmed;
      persistIndex();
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
  };
}