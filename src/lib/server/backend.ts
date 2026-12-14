import "server-only";
import { getServerEnv } from "@/config/env";

export const BACKEND_TIMEOUT_MS = 15_000;

export interface BackendRequest {
  method?: "GET" | "POST" | "PATCH";
  /** Path relative to BACKEND_API_URL, without leading slash, e.g. "auth/me". */
  path: string;
  search?: URLSearchParams;
  token?: string;
  body?: string;
  timeoutMs?: number;
}

/**
 * Server-to-server call to the NestJS API. Only explicitly chosen headers
 * are sent; nothing from the browser request is forwarded implicitly.
 */
export async function backendFetch(request: BackendRequest): Promise<Response> {
  const { BACKEND_API_URL } = getServerEnv();
  const url = new URL(`${BACKEND_API_URL}/${request.path}`);
  if (request.search) url.search = request.search.toString();

  const headers: Record<string, string> = { Accept: "application/json" };
  if (request.token) headers.Authorization = `Bearer ${request.token}`;
  if (request.body !== undefined) headers["Content-Type"] = "application/json";

  return fetch(url, {
    method: request.method ?? "GET",
    headers,
    body: request.body,
    cache: "no-store",
    redirect: "manual",
    signal: AbortSignal.timeout(request.timeoutMs ?? BACKEND_TIMEOUT_MS),
  });
}

/** Parse a JSON body without throwing on empty or invalid content. */
export async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
