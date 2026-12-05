// Builds the argv array used to spawn llama-server for a model.
// Pure function: no I/O, no globals — trivially unit-testable.
//
// Returns an argument array for Bun.spawn. Shell command strings are
// never produced anywhere in this codebase.

export function buildLlamaServerArgs(model, config) {
  return [
    config.llamaServerPath,
    "-m",
    model.modelPath,
    "--host",
    "127.0.0.1",
    "--port",
    String(model.port),
    "--no-webui",
    ...model.args,
  ];
}