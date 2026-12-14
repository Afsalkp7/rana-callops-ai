"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils/cn";

export async function copyToClipboard(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies a value without ever logging it. The label is used for the
 * accessible name and the confirmation toast; the value is never shown in it.
 */
export function CopyButton({
  value,
  label,
  className,
  showText = false,
}: {
  value: string;
  label: string;
  className?: string;
  showText?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function handleCopy() {
    const ok = await copyToClipboard(value);
    if (!ok) {
      toast.error("Copy failed. Select the value and copy it manually.");
      return;
    }
    setCopied(true);
    toast.success(`${label} copied to clipboard`);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md text-text-muted transition-colors duration-100 hover:bg-surface-muted hover:text-text",
        showText ? "h-8 border border-border bg-surface px-2.5 text-label-md text-text" : "p-1.5",
        className,
      )}
    >
      {copied ? <Check className="size-3.5 text-success" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
      {showText ? <span>{copied ? "Copied" : "Copy"}</span> : null}
    </button>
  );
}

/** Monospace identifier with a copy action. */
export function CopyableId({
  value,
  label,
  className,
  truncate = false,
}: {
  value: string | null | undefined;
  label: string;
  className?: string;
  truncate?: boolean;
}) {
  if (!value) return <span className="text-text-muted">—</span>;
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1", className)}>
      <code className={cn("font-mono text-mono-sm text-text", truncate ? "truncate" : "break-all")} title={value}>
        {value}
      </code>
      <CopyButton value={value} label={label} />
    </span>
  );
}
