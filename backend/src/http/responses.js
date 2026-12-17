// Small helpers so every endpoint returns consistent JSON shapes.
// CORS headers are attached to every response so any browser UI,
// regardless of origin, can use this local API.

export const CORS_HEADERS = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, DELETE, OPTIONS",
  "access-control-allow-headers": "content-type",
};

export function json(data, status = 200) {
  return Response.json(data, { status, headers: CORS_HEADERS });
}

export function errorResponse(message, status) {
  return Response.json({ error: message }, { status, headers: CORS_HEADERS });
}

export function fileResponse(file, contentType) {
  return new Response(file, {
    headers: { ...CORS_HEADERS, "content-type": contentType },
  });
}

/** In-memory bytes with extra headers (e.g. content-disposition). */
export function bytesResponse(bytes, contentType, extraHeaders = {}) {
  return new Response(bytes, {
    headers: { ...CORS_HEADERS, "content-type": contentType, ...extraHeaders },
  });
}

export function preflightResponse() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}