// Builds the argv array used to spawn one-shot llama-tts for a generation.
// Pure function: no I/O, no globals — trivially unit-testable.
//
// Flags mirror the proven per-model commands in void/*/command.sh:
// -m model, -mm mmproj, -p prompt, --tts-voice, --tts-lang, --output.
// Cloned voices use --tts-speaker-file instead of --tts-voice — the two
// are mutually exclusive (the engine exits 1 when both are given).
// Model-specific extras (e.g. Soprano's `--temp 0`) ride along in
// model.args. Shell command strings are never produced anywhere.

export function buildLlamaTtsArgs(model, text, voice, lang, outputPath, config, speakerFile) {
  return [
    config.llamaTtsPath,
    "-m",
    model.modelPath,
    ...(model.mmprojPath ? ["-mm", model.mmprojPath] : []),
    "-p",
    text,
    // A speaker file (cloned voice) wins over a plain voice name; the
    // two flags are never passed together.
    ...(speakerFile
      ? ["--tts-speaker-file", speakerFile]
      : voice
        ? ["--tts-voice", voice]
        : []),
    ...(lang ? ["--tts-lang", lang] : []),
    ...model.args,
    "--output",
    outputPath,
  ];
}