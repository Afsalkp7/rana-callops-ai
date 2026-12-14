import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "link";
type Size = "sm" | "md" | "lg" | "icon";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-hover border border-transparent",
  secondary: "bg-surface text-text border border-border hover:bg-surface-muted",
  ghost: "bg-transparent text-text-secondary border border-transparent hover:bg-surface-muted hover:text-text",
  danger: "bg-error text-white border border-transparent hover:bg-[#9a1515]",
  link: "bg-transparent text-primary border-0 px-0 hover:underline underline-offset-2",
};

const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-label-md gap-1.5",
  md: "h-9 px-4 text-label-lg gap-2",
  lg: "h-10 px-5 text-label-lg gap-2",
  icon: "h-8 w-8 p-0 justify-center",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = "primary", size = "md", loading = false, asChild = false, className, children, disabled, type, ...props },
  ref,
) {
  const classes = cn(
    "inline-flex items-center justify-center whitespace-nowrap rounded-md font-medium transition-colors duration-100 ease-out",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    "disabled:pointer-events-none disabled:bg-disabled disabled:text-on-disabled disabled:border-transparent",
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  if (asChild) {
    return (
      <Slot.Root ref={ref} className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      ref={ref}
      type={type ?? "button"}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  );
});
