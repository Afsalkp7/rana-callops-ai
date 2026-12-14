/**
 * Normalised error model shared by the browser API client and the BFF.
 * Backend errors use the NestJS shape: { statusCode, message: string | string[], error }.
 */

export type ApiErrorKind =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "rate_limited"
  | "server"
  | "unavailable"
  | "network"
  | "timeout"
  | "unknown";

const GENERIC_MESSAGES: Record<ApiErrorKind, string> = {
  validation: "Some fields are invalid. Review the highlighted values and try again.",
  unauthorized: "Your session has expired. Sign in again to continue.",
  forbidden: "You do not have permission to perform this action.",
  not_found: "The requested resource was not found or you do not have access to it.",
  conflict: "The request conflicts with the current state of the resource.",
  rate_limited: "Too many requests. Wait a moment and try again.",
  server: "An unexpected server error occurred. Try again later.",
  unavailable: "The CallOps service is temporarily unavailable. Try again shortly.",
  network: "Unable to reach CallOps. Check your network connection and try again.",
  timeout: "The request timed out. Try again.",
  unknown: "Something went wrong. Try again.",
};

export class ApiError extends Error {
  readonly status: number;
  readonly kind: ApiErrorKind;
  readonly details: string[];
  readonly body: unknown;

  constructor(params: {
    status: number;
    kind: ApiErrorKind;
    message: string;
    details?: string[];
    body?: unknown;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.status = params.status;
    this.kind = params.kind;
    this.details = params.details ?? [];
    this.body = params.body;
  }
}

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 400 || status === 422) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 429) return "rate_limited";
  if (status === 502 || status === 503 || status === 504) return "unavailable";
  if (status >= 500) return "server";
  return "unknown";
}

function extractMessages(body: unknown): string[] {
  if (!body || typeof body !== "object") return [];
  const message = (body as { message?: unknown }).message;
  if (typeof message === "string" && message.trim()) return [message.trim()];
  if (Array.isArray(message)) {
    return message.filter((m): m is string => typeof m === "string" && m.trim().length > 0);
  }
  return [];
}

/**
 * Build an ApiError from an HTTP status and parsed body.
 * Server-side (5xx) messages are never shown verbatim to avoid leaking internals.
 */
export function normalizeApiError(status: number, body: unknown): ApiError {
  const kind = kindFromStatus(status);
  const messages = extractMessages(body);
  const exposeBackendMessage = status >= 400 && status < 500 && messages.length > 0;

  let message = GENERIC_MESSAGES[kind];
  let details: string[] = [];

  if (exposeBackendMessage) {
    if (messages.length === 1) {
      message = messages[0]!;
    } else {
      details = messages;
    }
  }

  return new ApiError({ status, kind, message, details, body });
}

/** Convert anything thrown by fetch/abort into an ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (error instanceof DOMException || (error instanceof Error && error.name === "TimeoutError")) {
    if (error.name === "TimeoutError") {
      return new ApiError({ status: 0, kind: "timeout", message: GENERIC_MESSAGES.timeout });
    }
    if (error.name === "AbortError") {
      return new ApiError({ status: 0, kind: "network", message: "The request was cancelled." });
    }
  }

  if (error instanceof TypeError) {
    return new ApiError({ status: 0, kind: "network", message: GENERIC_MESSAGES.network });
  }

  return new ApiError({ status: 0, kind: "unknown", message: GENERIC_MESSAGES.unknown });
}

export function genericMessage(kind: ApiErrorKind): string {
  return GENERIC_MESSAGES[kind];
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/** Errors that will not succeed on retry without user action. */
export function isNonRetryable(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  return ["validation", "unauthorized", "forbidden", "not_found", "conflict"].includes(error.kind);
}
