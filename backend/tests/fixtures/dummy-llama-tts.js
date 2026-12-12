#!/usr/bin/env bun
// Dummy stand-in for the llama-tts binary, used by runner tests.
// Parses the same flags the real tool receives (-m, -mm, -p,
// --tts-voice, --tts-lang, --output) and selects behavior from the
// prompt text:
//   (default)    write a fake WAV to --output, exit 0
//   FAIL         write a partial file, then exit 1 with stderr detail
//   CRASH        exit 3 immediately
//   SLOW         hang (dies on SIGTERM — tests plain timeouts)
//   STUBBORN     hang, ignore SIGTERM but leave a marker (tests that
//                SIGTERM was sent and SIGKILL escalation works)
//   SLOW_OK-*    sleep 200ms, then succeed; with DUMMY_TTS_EVENTS set,
//                append start/end lines to that file (tests the FIFO
//                queue serialization)

import { appendFileSync } from "node:fs";

const argv = process.argv.slice(2);
function flag(name) {
  const i = argv.indexOf(name);
  return i !== -1 ? argv[i + 1] : undefined;
}

const text = flag("-p") ?? "";
const output = flag("--output");
if (!output) {
  console.error("dummy-llama-tts: missing --output");
  process.exit(2);
}

const FAKE_WAV = "RIFFfake-wav-bytes-for-tests";

function logEvent(line) {
  if (process.env.DUMMY_TTS_EVENTS) appendFileSync(process.env.DUMMY_TTS_EVENTS, line + "\n");
}

if (text === "FAIL") {
  await Bun.write(output, "partial"); // a real tool may leave partial output behind
  console.error("synthesis exploded");
  process.exit(1);
} else if (text === "CRASH") {
  process.exit(3);
} else if (text === "SLOW" || text === "STUBBORN") {
  if (text === "STUBBORN") {
    // Keep running after SIGTERM, but leave a marker so the test can
    // prove SIGTERM arrived before the SIGKILL escalation.
    process.on("SIGTERM", () => {
      void Bun.write(`${output}.term`, "sigterm");
    });
  }
  await Bun.write(`${output}.stuck`, "stuck");
  setInterval(() => {}, 1000); // hang forever
} else {
  if (text.startsWith("SLOW_OK")) {
    logEvent(`start ${text}`);
    await Bun.sleep(200);
    logEvent(`end ${text}`);
  }
  await Bun.write(output, FAKE_WAV);
}