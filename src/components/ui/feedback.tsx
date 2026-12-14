import type { ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, OctagonAlert, RefreshCw, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils/cn";

type AlertTone = "info" | "success" | "warning" | "error";

const ALERT_STYLES: Record<AlertTone, { box: string; icon: LucideIcon; iconClass: string }> = {
  info: { box: "border-info/40 bg-info-container text-on-info-container", icon: Info, iconClass: "text-info" },
  success: {
    box: "border-success/40 bg-success-container text-on-success-container",
    icon: CheckCircle2,
    iconClass: "text-success",
  },
  warning: {
    box: "border-warning/50 bg-warning-container text-on-warning-container",
    icon: AlertTriangle,
    iconClass: "text-warning",
  },
  error: { box: "border-error/50 bg-error-container text-on-error-container", icon: OctagonAlert, iconClass: "text-error" },
};

export function Alert({
  tone = "info",
  title,
  children,
  action,
  className,
  role,
}: {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "alert" | "status";
}) {
  const style = ALERT_STYLES[tone];
  const Icon = style.icon;
  return (
    <div
      role={role ?? (tone === "error" ? "alert" : "status")}
      className={cn("flex flex-col gap-3 rounded-lg border px-4 py-3 sm:flex-row sm:items-start", style.box, className)}
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", style.iconClass)} aria-hidden />
      <div className="min-w-0 flex-1 text-body-sm">
        {title ? <p className="text-label-lg">{title}</p> : null}
        {children ? <div className={cn(title ? "mt-0.5" : undefined)}>{children}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-6 py-12 text-center", className)}>
      <div className="flex size-12 items-center justify-center rounded-full bg-surface-muted text-primary">
        <Icon className="size-6" aria-hidden />
      </div>
      <h3 className="font-headline text-title-md text-text">{title}</h3>
      {description ? <p className="max-w-md text-body-md text-text-secondary">{description}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

function errorTitle(error: unknown): string {
  if (!(error instanceof ApiError)) return "Unable to load data";
  switch (error.kind) {
    case "forbidden":
      return "Access denied";
    case "not_found":
      return "Not found";
    case "network":
      return "Network error";
    case "timeout":
      return "Request timed out";
    case "unavailable":
      return "Service unavailable";
    default:
      return "Unable to load data";
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again.";
}

/** Inline error panel with retry for failed queries. */
export function ErrorState({
  error,
  onRetry,
  retrying,
  className,
  compact = false,
}: {
  error: unknown;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
  compact?: boolean;
}) {
  const canRetry = onRetry && !(error instanceof ApiError && ["forbidden", "not_found"].includes(error.kind));
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center gap-2 text-center", compact ? "px-4 py-6" : "px-6 py-12", className)}
    >
      <div className="flex size-10 items-center justify-center rounded-full bg-error-container text-error">
        <OctagonAlert className="size-5" aria-hidden />
      </div>
      <p className="font-headline text-title-md text-text">{errorTitle(error)}</p>
      <p className="max-w-md text-body-sm text-text-secondary">{errorMessage(error)}</p>
      {canRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry} loading={retrying} className="mt-1">
          {retrying ? null : <RefreshCw className="size-3.5" aria-hidden />}
          Try again
        </Button>
      ) : null}
    </div>
  );
}

export function ValidationDetails({ error }: { error: unknown }) {
  if (!(error instanceof ApiError) || error.details.length === 0) return null;
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-4">
      {error.details.map((detail) => (
        <li key={detail}>{detail}</li>
      ))}
    </ul>
  );
}
