import createClient from "openapi-fetch";
import { env } from "@/env";
import { networkError, toApiError } from "./errors";
import type { paths } from "./schema";

/**
 * Typed client for the Furtu API. Paths, params and bodies are checked against the contract
 * generated from openapi.json (`npm run api:types`). The staff session is an HttpOnly cookie,
 * so every request is sent with credentials.
 */
export const api = createClient<paths>({
  baseUrl: env.apiUrl,
  credentials: "include",
  headers: { Accept: "application/json" },
});

type FetchResult<T> =
  { data: T; error?: never; response: Response } | { data?: never; error: unknown; response: Response };

/**
 * Awaits an openapi-fetch call and returns its data, or throws an ApiError.
 *
 *   const { orders } = await unwrap(api.GET("/v1/admin/orders", { params: { query: { status } } }));
 */
export async function unwrap<T>(request: Promise<FetchResult<T>>): Promise<NonNullable<T>> {
  let result: FetchResult<T>;
  try {
    result = await request;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw networkError();
  }
  if (result.error !== undefined || !result.response.ok) {
    throw toApiError(result.response.status, result.error);
  }
  if (result.data == null) throw toApiError(result.response.status, null);
  return result.data;
}
