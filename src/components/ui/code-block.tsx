"use client";

import { useMemo, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/utils/cn";

/** Plain-text code block. Content is rendered as text, never as HTML. */
export function CodeBlock({
  code,
  label = "Code snippet",
  language,
  className,
}: {
  code: string;
  label?: string;
  language?: string;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-inverse", className)}>
      <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5">
        <span className="font-mono text-mono-sm text-inverse-text/70">{language ?? ""}</span>
        <CopyButton value={code} label={label} className="text-inverse-text/80 hover:bg-white/10 hover:text-white" />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-mono-sm leading-5 text-inverse-text">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** Pretty-printed JSON viewer with copy and collapse controls. */
export function JsonViewer({
  value,
  label = "JSON payload",
  maxCollapsedLines = 24,
  className,
}: {
  value: unknown;
  label?: string;
  maxCollapsedLines?: number;
  className?: string;
}) {
  const json = useMemo(() => {
    try {
      return JSON.stringify(value ?? {}, null, 2);
    } catch {
      return "{}";
    }
  }, [value]);
  const lines = json.split("\n");
  const collapsible = lines.length > maxCollapsedLines;
  const [expanded, setExpanded] = useState(false);
  const shown = collapsible && !expanded ? lines.slice(0, maxCollapsedLines).join("\n") + "\n…" : json;

  return (
    <div className={cn("overflow-hidden rounded-lg border border-border bg-surface-muted", className)}>
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5">
        <span className="font-mono text-mono-sm text-text-muted">application/json</span>
        <div className="flex items-center gap-1">
          {collapsible ? (
            <button
              type="button"
              className="rounded-md px-2 py-1 text-label-md text-primary hover:bg-surface"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded ? "Collapse" : `Show all ${lines.length} lines`}
            </button>
          ) : null}
          <CopyButton value={json} label={label} showText />
        </div>
      </div>
      <pre className="max-h-[480px] overflow-auto p-4 font-mono text-mono-sm leading-5 text-text">
        <code>{shown}</code>
      </pre>
    </div>
  );
}
