// Dummy stand-in for llama-server, used by process-manager tests.
// Serves GET /health and ignores every other argument, so it can be
// spawned the same way a real server would be.
//
// Behavior is selected with --behavior (or the DUMMY_BEHAVIOR env var):
//   ok      (default) serve /health immediately
//   silent  stay alive but never serve (used to test startup timeouts)
//   crash   exit with code 3 shortly after start

const args = process.argv;
const portIndex = args.indexOf("--port");
const port = portIndex !== -1 ? Number(args[portIndex + 1]) : 0;
const behaviorIndex = args.indexOf("--behavior");
const behavior =
  (behaviorIndex !== -1 ? args[behaviorIndex + 1] : null) ?? process.env.DUMMY_BEHAVIOR ?? "ok";

console.log(`dummy-server started (port ${port}, behavior ${behavior})`);

if (behavior === "silent") {
  // Stay alive but never listen: exercises the readiness timeout.
  setInterval(() => {}, 1000);
} else if (behavior === "crash") {
  setTimeout(() => process.exit(3), 150);
} else if (behavior === "slow-tts") {
  // Serves /health, but /tts hangs (used to test client timeouts).
  Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch: (req) => {
      const path = new URL(req.url).pathname;
      if (path === "/health") return Response.json({ status: "ok" });
      if (path === "/tts") return new Promise(() => {}); // never resolves
      return new Response("not found", { status: 404 });
    },
  });
} else {
  Bun.serve({
    hostname: "127.0.0.1",
    port,
    fetch: async (req) => {
      const path = new URL(req.url).pathname;
      if (path === "/health") return Response.json({ status: "ok" });
      if (path === "/tts") {
        const body = await req.json().catch(() => ({}));
        // Deterministic failure for client error-path tests.
        if (body.input === "FAIL") {
          return Response.json({ error: { message: "synthesis exploded" } }, { status: 500 });
        }
        return new Response(FAKE_WAV, { headers: { "content-type": "audio/wav" } });
      }
      return new Response("not found", { status: 404 });
    },
  });
}

// Minimal fake "WAV" payload (not a valid WAV; fine for transport tests).
const FAKE_WAV = new TextEncoder().encode("RIFFfake-wav-bytes-for-tests");