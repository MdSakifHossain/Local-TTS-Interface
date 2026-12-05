// Small helpers so every endpoint returns consistent JSON shapes.

export function json(data, status = 200) {
  return Response.json(data, { status });
}

export function errorResponse(message, status) {
  return Response.json({ error: message }, { status });
}