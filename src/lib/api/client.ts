import { CSRF_HEADER, CSRF_HEADER_VALUE } from "@/lib/auth/constants";
import { ApiError, normalizeApiError, toApiError } from "@/lib/api/errors";

export const REQUEST_TIMEOUT_MS = 20_000;

export type QueryValue = string | number | boolean | null | undefined;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  query?: Record<string, QueryValue>;
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Status codes whose JSON body should be returned instead of thrown. */
  acceptStatuses?: number[];
}

/** Serialise query params, dropping empty values. */
export function buildQuery(query?: Record<string, QueryValue>): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, String(value));
  }
  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}

/**
 * Same-origin request to a Next.js route handler. The browser never talks
 * to the NestJS API directly and never sees the JWT.
 */
export async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const timeout = AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (method !== "GET") headers[CSRF_HEADER] = CSRF_HEADER_VALUE;
  if (options.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${url}${buildQuery(options.query)}`, {
      method,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      credentials: "same-origin",
      cache: "no-store",
      signal,
    });
  } catch (error) {
    throw toApiError(error);
  }

  let body: unknown = null;
  const text = await response.text().catch(() => "");
  if (text) {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }

  if (response.ok || options.acceptStatuses?.includes(response.status)) {
    return body as T;
  }
  throw normalizeApiError(response.status, body);
}

/** Call an allowlisted backend endpoint through the BFF proxy. */
export function backend<T>(path: string, options?: RequestOptions): Promise<T> {
  const clean = path.replace(/^\/+/, "");
  return request<T>(`/api/backend/${clean}`, options);
}

export { ApiError };
