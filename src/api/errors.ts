/**
 * Every failed API call becomes an ApiError. The API's error body is
 *   { "error": { "code": "…", "message": "…", "fields": { "slug": "…" } } }
 * and `message` is written to be shown to staff as-is.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly fields: Record<string, string> | undefined;

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isNotFound() {
    return this.status === 404;
  }
}

const NETWORK_MESSAGE = "Can't reach the server. Check your internet connection and try again.";
const SERVER_MESSAGE = "Something went wrong on our side. Please try again.";

export function networkError(): ApiError {
  return new ApiError(0, "network", NETWORK_MESSAGE);
}

function fallbackMessage(status: number): string {
  if (status === 401) return "Please sign in.";
  if (status === 403) return "Your account can't do that.";
  if (status === 404) return "This item no longer exists.";
  if (status === 413) return "That's too large to send.";
  if (status === 429) return "Too many attempts. Wait a minute and try again.";
  return SERVER_MESSAGE;
}

/** Builds an ApiError from a non-2xx response body (parsed JSON, raw text or nothing). */
export function toApiError(status: number, body: unknown): ApiError {
  if (body && typeof body === "object" && "error" in body) {
    const err = (body as { error?: { code?: unknown; message?: unknown; fields?: unknown } }).error;
    if (err && typeof err === "object") {
      const code = typeof err.code === "string" ? err.code : "error";
      // 5xx messages from proxies or crashes are not meant for staff.
      const message =
        status < 500 && typeof err.message === "string" && err.message ? err.message : fallbackMessage(status);
      const fields = err.fields && typeof err.fields === "object" ? (err.fields as Record<string, string>) : undefined;
      return new ApiError(status, code, message, fields);
    }
  }
  return new ApiError(status, status >= 500 ? "internal" : "error", fallbackMessage(status));
}

/** A message that is always safe and useful to show, whatever was thrown. */
export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message;
  return SERVER_MESSAGE;
}

/** Field errors from a 409/422 response, or an empty object. */
export function fieldErrors(err: unknown): Record<string, string> {
  return err instanceof ApiError && err.fields ? err.fields : {};
}
