import { cn } from "@/lib/utils/cn";

/** CallOps product mark (from the Stitch design). Independent of RANA AI branding. */
export function LogoMark({ size = 26, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden className={className}>
      <rect width="32" height="32" rx="6" fill="#0F766E" />
      <path
        d="M9 11C9 9.89543 9.89543 9 11 9H13.5L15 13L12.75 14.5C13.6 16.3 15.1 17.8 16.9 18.65L18.4 16.4L22.4 17.9V20.4C22.4 21.5046 21.5046 22.4 20.4 22.4C14.1039 22.4 9 17.2961 9 11Z"
        stroke="#3FD8C8"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="22" cy="10" r="2.25" fill="#3FD8C8" />
    </svg>
  );
}

export function Logo({ className, inverse = false }: { className?: string; inverse?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className={cn("font-headline text-title-md", inverse ? "text-inverse-text" : "text-text")}>CallOps</span>
    </span>
  );
}
