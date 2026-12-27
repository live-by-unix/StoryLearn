// HTTP helpers for Pages Functions.

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

export function err(status, message, extra = {}) {
  return json({ error: message, ...extra }, status);
}

const MAX_BODY_BYTES = 256 * 1024; // 256 KiB request body cap

export async function readJson(request) {
  const len = Number(request.headers.get('Content-Length') || 0);
  if (len > MAX_BODY_BYTES) {
    throw new HttpError(413, 'Request body too large');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    throw new HttpError(413, 'Request body too large');
  }
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new HttpError(400, 'Request body must be a JSON object');
    }
    return parsed;
  } catch (e) {
    if (e instanceof HttpError) throw e;
    throw new HttpError(400, 'Invalid JSON body');
  }
}

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wrap a handler so thrown HttpErrors become clean JSON responses and
// unexpected errors are sanitized (no stack traces leak to clients).
export function handle(fn) {
  return async (context) => {
    try {
      return await fn(context);
    } catch (e) {
      if (e instanceof HttpError) return err(e.status, e.message);
      console.error('Unhandled API error:', e?.message || e);
      return err(500, 'Internal server error');
    }
  };
}
