/**
 * URL safety helpers: open-redirect protection for return URLs and
 * validation of external links before they are rendered as anchors.
 */

const BLOCKED_RETURN_PREFIXES = ["/api", "/login", "/session-expired", "/_next"];

/**
 * Returns a same-origin relative path that is safe to redirect to,
 * or null if the input could send the user elsewhere.
 */
export function safeReturnPath(value: string | null | undefined): string | null {
  if (!value || typeof value !== "string") return null;
  if (value.length > 512) return null;
  // Must be an absolute path on this origin; reject protocol-relative and backslash tricks.
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return null;

  let parsed: URL;
  try {
    parsed = new URL(value, "https://callops.invalid");
  } catch {
    return null;
  }
  if (parsed.origin !== "https://callops.invalid") return null;

  const path = parsed.pathname;
  if (BLOCKED_RETURN_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return null;
  }
  return `${path}${parsed.search}`;
}

/** True only for absolute http(s) URLs without embedded credentials. */
export function isSafeExternalUrl(value: string | null | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

/** Attributes for links that leave the application. */
export const EXTERNAL_LINK_PROPS = {
  target: "_blank",
  rel: "noopener noreferrer nofollow",
  referrerPolicy: "no-referrer",
} as const;
