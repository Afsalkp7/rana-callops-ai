import { cn } from "@/lib/utils/cn";
import { TONE_CLASSES, TONE_DOT_CLASSES, describeStatus, type StatusDomain } from "@/lib/utils/status";

/**
 * Status pill. Always renders a text label alongside the colour so that
 * status is never conveyed by colour alone.
 */
export function StatusBadge({
  domain,
  value,
  className,
}: {
  domain: StatusDomain;
  value: string | boolean | null | undefined;
  className?: string;
}) {
  const { label, tone } = describeStatus(domain, value);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-label-md",
        TONE_CLASSES[tone],
        className,
      )}
      data-tone={tone}
    >
      <span className={cn("size-1.5 rounded-full", TONE_DOT_CLASSES[tone])} aria-hidden />
      {label}
    </span>
  );
}
