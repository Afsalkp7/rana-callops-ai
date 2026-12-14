import type { DeliveryStatus, ServiceState, WorkspaceStatus } from "@/lib/api/types";

export type StatusTone = "success" | "info" | "warning" | "retrying" | "error" | "neutral";

export interface StatusDescriptor {
  label: string;
  tone: StatusTone;
}

export const WORKSPACE_STATUS_MAP: Record<WorkspaceStatus, StatusDescriptor> = {
  active: { label: "Active", tone: "success" },
  inactive: { label: "Inactive", tone: "neutral" },
  suspended: { label: "Suspended", tone: "error" },
  archived: { label: "Archived", tone: "neutral" },
};

export const DELIVERY_STATUS_MAP: Record<DeliveryStatus, StatusDescriptor> = {
  pending: { label: "Pending", tone: "warning" },
  queued: { label: "Queued", tone: "info" },
  processing: { label: "Processing", tone: "info" },
  retrying: { label: "Retrying", tone: "retrying" },
  delivered: { label: "Delivered", tone: "success" },
  dead_letter: { label: "Dead letter", tone: "error" },
  skipped: { label: "Skipped", tone: "neutral" },
};

export const CALL_STATUS_MAP: Record<string, StatusDescriptor> = {
  completed: { label: "Completed", tone: "success" },
};

export const SERVICE_STATE_MAP: Record<ServiceState, StatusDescriptor> = {
  up: { label: "Connected", tone: "success" },
  down: { label: "Unavailable", tone: "error" },
};

export const WEBHOOK_ENABLED_MAP: Record<"true" | "false", StatusDescriptor> = {
  true: { label: "Enabled", tone: "success" },
  false: { label: "Disabled", tone: "neutral" },
};

function humanize(value: string): string {
  const spaced = value.replace(/[_-]+/g, " ").trim();
  return spaced ? spaced[0]!.toUpperCase() + spaced.slice(1) : "Unknown";
}

export type StatusDomain = "workspace" | "delivery" | "call" | "service" | "webhook";

/** Resolve any backend status value to a label + tone. Unknown values fall back to neutral. */
export function describeStatus(domain: StatusDomain, value: string | boolean | null | undefined): StatusDescriptor {
  if (value === null || value === undefined || value === "") {
    return { label: "Unknown", tone: "neutral" };
  }
  const key = String(value);
  const map: Record<string, StatusDescriptor> =
    domain === "workspace"
      ? WORKSPACE_STATUS_MAP
      : domain === "delivery"
        ? DELIVERY_STATUS_MAP
        : domain === "call"
          ? CALL_STATUS_MAP
          : domain === "service"
            ? SERVICE_STATE_MAP
            : WEBHOOK_ENABLED_MAP;
  return map[key] ?? { label: humanize(key), tone: "neutral" };
}

export const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-success-container text-on-success-container",
  info: "bg-info-container text-on-info-container",
  warning: "bg-warning-container text-on-warning-container",
  retrying: "bg-retrying-container text-on-retrying-container",
  error: "bg-error-container text-on-error-container",
  neutral: "bg-neutral-container text-on-neutral-container",
};

export const TONE_DOT_CLASSES: Record<StatusTone, string> = {
  success: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  retrying: "bg-retrying",
  error: "bg-error",
  neutral: "bg-neutral",
};
