import { z } from "zod";

/*
 * Client-side mirrors of backend validation:
 *   CreateWorkspaceDto, WorkspaceOwnerDto, OrganizationDto, ContactDto,
 *   AddressDto, WebhookConfigDto, WorkspaceSettingsDto, UpdateWebhookDto,
 *   common/utils/metadata.util.ts and common/utils/webhook-url.util.ts.
 * The backend remains authoritative; these give immediate feedback.
 */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const METADATA_MAX_BYTES = 16_384;
export const METADATA_MAX_DEPTH = 5;
const FORBIDDEN_METADATA_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export const WEBHOOK_LIMITS = {
  maxAttempts: { min: 1, max: 10, default: 5 },
  backoffDelayMs: { min: 1000, max: 60_000, default: 2000 },
  timeoutMs: { min: 1000, max: 30_000, default: 5000 },
} as const;

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100)
    .replace(/-+$/g, "");
}

function utf8Bytes(value: string): number {
  return new TextEncoder().encode(value).byteLength;
}

/** Same rules as backend validateWebhookUrl + IsUrl({ protocols: http/https, require_tld: false }). */
export function webhookUrlError(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Webhook endpoint URL is required";
  if (trimmed.length > 2048) return "URL cannot exceed 2,048 characters";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return "Enter a valid absolute URL, e.g. https://crm.example.com/webhooks";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "URL must use HTTP or HTTPS";
  if (url.username || url.password) return "URL must not contain credentials";
  if (url.hash || trimmed.includes("#")) return "URL must not contain a fragment (#)";
  if (!url.hostname || url.hostname.includes("_")) return "Enter a valid host name";
  return null;
}

const webhookUrlSchema = z.string().superRefine((value, ctx) => {
  const error = webhookUrlError(value);
  if (error) ctx.addIssue({ code: "custom", message: error });
});

const intInRange = (label: string, min: number, max: number) =>
  z
    .number({ error: `${label} is required` })
    .refine((n) => Number.isFinite(n), `${label} is required`)
    .refine((n) => Number.isInteger(n), `${label} must be a whole number`)
    .refine((n) => n >= min && n <= max, `${label} must be between ${min.toLocaleString("en-US")} and ${max.toLocaleString("en-US")}`);

const optionalText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} cannot exceed ${max} characters`);

const optionalEmail = z
  .string()
  .trim()
  .max(254, "Email cannot exceed 254 characters")
  .refine((v) => v === "" || z.email().safeParse(v).success, "Enter a valid email address");

const optionalWebUrl = z
  .string()
  .trim()
  .refine((v) => {
    if (v === "") return true;
    try {
      const url = new URL(v);
      return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
    } catch {
      return false;
    }
  }, "Enter a valid URL including https://");

/** Validate a metadata JSON string. Returns an error message or null. */
export function metadataError(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return "Metadata must be valid JSON";
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return "Metadata must be a JSON object, e.g. {\"region\": \"ap-south-1\"}";
  }
  if (utf8Bytes(JSON.stringify(parsed)) > METADATA_MAX_BYTES) return "Metadata cannot exceed 16 KB";

  const inspect = (value: unknown, depth: number): string | null => {
    if (depth > METADATA_MAX_DEPTH) return "Metadata nesting cannot exceed 5 levels";
    if (Array.isArray(value)) {
      for (const item of value) {
        const err = inspect(item, depth + 1);
        if (err) return err;
      }
      return null;
    }
    if (value !== null && typeof value === "object") {
      for (const [key, item] of Object.entries(value)) {
        if (key.startsWith("$") || key.includes(".") || FORBIDDEN_METADATA_KEYS.has(key)) {
          return `Invalid metadata key "${key}": keys cannot start with $, contain dots, or be reserved names`;
        }
        const err = inspect(item, depth + 1);
        if (err) return err;
      }
    }
    return null;
  };
  return inspect(parsed, 0);
}

export const webhookFormSchema = z.object({
  url: webhookUrlSchema,
  enabled: z.boolean(),
  maxAttempts: intInRange("Maximum attempts", WEBHOOK_LIMITS.maxAttempts.min, WEBHOOK_LIMITS.maxAttempts.max),
  backoffDelayMs: intInRange(
    "Backoff delay",
    WEBHOOK_LIMITS.backoffDelayMs.min,
    WEBHOOK_LIMITS.backoffDelayMs.max,
  ),
  timeoutMs: intInRange("Timeout", WEBHOOK_LIMITS.timeoutMs.min, WEBHOOK_LIMITS.timeoutMs.max),
});

export type WebhookFormValues = z.infer<typeof webhookFormSchema>;

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(1, "Workspace name is required").max(120, "Name cannot exceed 120 characters"),
  slug: z
    .string()
    .trim()
    .min(1, "Workspace slug is required")
    .max(100, "Slug cannot exceed 100 characters")
    .regex(SLUG_PATTERN, "Use lowercase letters, numbers and single hyphens (e.g. abc-hospital)"),
  description: optionalText(1000, "Description"),
  owner: z.object({
    firstName: z.string().trim().min(1, "First name is required").max(100, "First name cannot exceed 100 characters"),
    lastName: optionalText(100, "Last name"),
    email: z
      .string()
      .trim()
      .min(1, "Owner email is required")
      .max(254, "Email cannot exceed 254 characters")
      .refine((v) => z.email().safeParse(v).success, "Enter a valid email address"),
    phone: optionalText(30, "Phone"),
    password: z
      .string()
      .min(12, "Password must be at least 12 characters")
      .refine((v) => utf8Bytes(v) <= 72, "Password cannot exceed 72 bytes"),
  }),
  organization: z.object({
    legalName: optionalText(200, "Legal name"),
    industry: optionalText(100, "Industry"),
    website: optionalWebUrl,
    companySize: optionalText(50, "Company size"),
    logoUrl: optionalWebUrl,
    externalId: optionalText(100, "External ID"),
  }),
  contact: z.object({
    name: optionalText(100, "Contact name"),
    email: optionalEmail,
    phone: optionalText(30, "Contact phone"),
    designation: optionalText(100, "Designation"),
  }),
  address: z.object({
    line1: optionalText(200, "Address line 1"),
    line2: optionalText(200, "Address line 2"),
    city: optionalText(100, "City"),
    state: optionalText(100, "State"),
    country: optionalText(100, "Country"),
    postalCode: optionalText(20, "Postal code"),
  }),
  webhook: webhookFormSchema,
  settings: z.object({
    timezone: optionalText(100, "Timezone"),
    locale: optionalText(20, "Locale"),
    currency: z
      .string()
      .trim()
      .refine((v) => v === "" || /^[A-Z]{3}$/.test(v), "Currency must be a 3-letter ISO code, e.g. INR"),
  }),
  metadata: z.string().superRefine((value, ctx) => {
    const error = metadataError(value);
    if (error) ctx.addIssue({ code: "custom", message: error });
  }),
});

export type CreateWorkspaceFormValues = z.infer<typeof createWorkspaceSchema>;

export const CREATE_WORKSPACE_DEFAULTS: CreateWorkspaceFormValues = {
  name: "",
  slug: "",
  description: "",
  owner: { firstName: "", lastName: "", email: "", phone: "", password: "" },
  organization: { legalName: "", industry: "", website: "", companySize: "", logoUrl: "", externalId: "" },
  contact: { name: "", email: "", phone: "", designation: "" },
  address: { line1: "", line2: "", city: "", state: "", country: "", postalCode: "" },
  webhook: {
    url: "",
    enabled: true,
    maxAttempts: WEBHOOK_LIMITS.maxAttempts.default,
    backoffDelayMs: WEBHOOK_LIMITS.backoffDelayMs.default,
    timeoutMs: WEBHOOK_LIMITS.timeoutMs.default,
  },
  settings: { timezone: "", locale: "", currency: "" },
  metadata: "",
};

type StringRecord = Record<string, string>;

/** Drop empty strings; return undefined if nothing remains. */
function compact<T extends StringRecord>(record: T): Partial<T> | undefined {
  const entries = Object.entries(record)
    .map(([k, v]) => [k, v.trim()] as const)
    .filter(([, v]) => v !== "");
  return entries.length ? (Object.fromEntries(entries) as Partial<T>) : undefined;
}

export interface CreateWorkspacePayload {
  name: string;
  slug: string;
  description?: string;
  owner: { firstName: string; lastName?: string; email: string; phone?: string; password: string };
  webhook: WebhookFormValues;
  organization?: Partial<CreateWorkspaceFormValues["organization"]>;
  contact?: Partial<CreateWorkspaceFormValues["contact"]>;
  address?: Partial<CreateWorkspaceFormValues["address"]>;
  settings?: Partial<CreateWorkspaceFormValues["settings"]>;
  metadata?: Record<string, unknown>;
}

/**
 * Convert validated form values into the backend payload. Optional values
 * that are empty are omitted entirely (forbidNonWhitelisted + IsOptional).
 */
export function toCreateWorkspacePayload(values: CreateWorkspaceFormValues): CreateWorkspacePayload {
  const ownerOptional = compact({ lastName: values.owner.lastName, phone: values.owner.phone });
  const payload: CreateWorkspacePayload = {
    name: values.name.trim(),
    slug: values.slug.trim().toLowerCase(),
    owner: {
      firstName: values.owner.firstName.trim(),
      email: values.owner.email.trim().toLowerCase(),
      password: values.owner.password,
      ...ownerOptional,
    },
    webhook: {
      url: values.webhook.url.trim(),
      enabled: values.webhook.enabled,
      maxAttempts: values.webhook.maxAttempts,
      backoffDelayMs: values.webhook.backoffDelayMs,
      timeoutMs: values.webhook.timeoutMs,
    },
  };

  const description = values.description.trim();
  if (description) payload.description = description;

  const organization = compact(values.organization);
  if (organization) payload.organization = organization;
  const contact = compact(values.contact);
  if (contact) payload.contact = { ...contact, ...(contact.email ? { email: contact.email.toLowerCase() } : {}) };
  const address = compact(values.address);
  if (address) payload.address = address;
  const settings = compact(values.settings);
  if (settings) payload.settings = settings;

  const metadata = values.metadata.trim();
  if (metadata) payload.metadata = JSON.parse(metadata) as Record<string, unknown>;

  return payload;
}

/** Only the webhook fields that differ from the current configuration. */
export function diffWebhookConfig(
  current: WebhookFormValues,
  next: WebhookFormValues,
): Partial<WebhookFormValues> {
  const changes: Partial<WebhookFormValues> = {};
  if (next.url.trim() !== current.url) changes.url = next.url.trim();
  if (next.enabled !== current.enabled) changes.enabled = next.enabled;
  if (next.maxAttempts !== current.maxAttempts) changes.maxAttempts = next.maxAttempts;
  if (next.backoffDelayMs !== current.backoffDelayMs) changes.backoffDelayMs = next.backoffDelayMs;
  if (next.timeoutMs !== current.timeoutMs) changes.timeoutMs = next.timeoutMs;
  return changes;
}

/** Backoff schedule used by the backend worker: backoff * 2^(attempt-1), capped at 1h. */
export function retrySchedule(maxAttempts: number, backoffDelayMs: number): { attempt: number; delayMs: number }[] {
  const schedule: { attempt: number; delayMs: number }[] = [];
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const delayMs = attempt === 1 ? 0 : Math.min(backoffDelayMs * 2 ** (attempt - 2), 3_600_000);
    schedule.push({ attempt, delayMs });
  }
  return schedule;
}
