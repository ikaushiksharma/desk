/** An error whose message is safe to show in the browser. */
export class UserError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

export function reply(data: unknown, status = 200, headers?: HeadersInit) {
  const response = Response.json(data, { status, headers });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const fail = (status: number, error: string) => reply({ error }, status);

export const isSecure = (request: Request) =>
  !!process.env.VERCEL || request.headers.get("x-forwarded-proto") === "https";

/** CSRF check for writes: JSON sent by a page on this same host. */
export function isTrustedWrite(request: Request) {
  const { headers } = request;
  const origin =
    (isSecure(request) ? "https://" : "http://") + headers.get("host");
  return (
    headers.get("origin") === origin &&
    headers.get("content-type") === "application/json"
  );
}

/** Parses a JSON object body. Returns null if it is malformed or too large. */
export async function readJson(
  request: Request,
  maxLength = 5120,
): Promise<Record<string, unknown> | null> {
  try {
    const text = await request.text();
    const body: unknown = text.length <= maxLength ? JSON.parse(text) : null;
    return body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
