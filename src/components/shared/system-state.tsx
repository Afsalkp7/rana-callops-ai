import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Logo } from "@/components/shared/logo";
import { cn } from "@/lib/utils/cn";

/** Full-page or in-shell status screen (403, 404, session expired, 503). */
export function SystemState({
  icon: Icon,
  code,
  title,
  description,
  actions,
  tone = "neutral",
  fullPage = false,
  children,
}: {
  icon: LucideIcon;
  code?: string;
  title: string;
  description: ReactNode;
  actions?: ReactNode;
  tone?: "neutral" | "error" | "warning";
  fullPage?: boolean;
  children?: ReactNode;
}) {
  const iconTone =
    tone === "error"
      ? "bg-error-container text-error"
      : tone === "warning"
        ? "bg-warning-container text-warning"
        : "bg-surface-muted text-primary";

  const body = (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4 text-center">
      <div className={cn("flex size-14 items-center justify-center rounded-full", iconTone)}>
        <Icon className="size-7" aria-hidden />
      </div>
      {code ? <p className="font-mono text-mono-sm text-text-muted">{code}</p> : null}
      <h1 className="font-headline text-headline-lg text-text">{title}</h1>
      <div className="text-body-md text-text-secondary">{description}</div>
      {children}
      {actions ? <div className="mt-2 flex flex-wrap items-center justify-center gap-2">{actions}</div> : null}
    </div>
  );

  if (!fullPage) return <div className="px-4 py-16 sm:py-24">{body}</div>;

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="flex h-14 items-center border-b border-border bg-surface px-6">
        <Logo />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 py-16">{body}</main>
    </div>
  );
}
