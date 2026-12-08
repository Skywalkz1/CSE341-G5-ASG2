import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "sky" | "sage" | "danger";
export type ButtonSize = "floor" | "child";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  loadingLabel?: string;
  children: ReactNode;
}

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-primary)] text-[var(--color-on-accent)] border-2 border-[var(--color-primary-hover)] hover:bg-[var(--color-primary-hover)] shadow-[var(--shadow-tactile)]",
  secondary:
    "bg-[var(--color-surface)] text-[var(--color-ink)] border-2 border-[var(--color-border-interactive)] hover:bg-[var(--color-surface-muted)] shadow-[var(--shadow-card)]",
  sky: "bg-[var(--color-sky)] text-[var(--color-on-accent)] border-2 border-[var(--color-sky-hover)] hover:bg-[var(--color-sky-hover)] shadow-[var(--shadow-tactile)]",
  sage: "bg-[var(--color-sage)] text-[var(--color-on-accent)] border-2 border-[var(--color-sage-hover)] hover:bg-[var(--color-sage-hover)] shadow-[var(--shadow-tactile)]",
  danger:
    "bg-[var(--color-danger)] text-[var(--color-on-accent)] border-2 border-[var(--color-danger-hover)] hover:bg-[var(--color-danger-hover)] shadow-[var(--shadow-tactile)]",
};

const SIZE_STYLES: Record<ButtonSize, string> = {
  floor: "min-h-[48px] min-w-[48px] px-4 py-2.5 text-base",
  child: "min-h-[64px] min-w-[64px] px-6 py-3.5 font-child text-[1.125rem] leading-[1.25]",
};

export function Button({
  variant = "primary",
  size = "floor",
  loading = false,
  loadingLabel,
  disabled,
  className = "",
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      data-touch-tier={size}
      className={[
        "child-interactive inline-flex items-center justify-center gap-2.5 rounded-[var(--radius-button)] font-semibold transition-colors",
        "active:translate-y-[2px] active:shadow-none",
        "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
        "disabled:cursor-not-allowed disabled:border-[var(--color-border-decorative)] disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)] disabled:shadow-none disabled:active:translate-y-0",
        VARIANT_STYLES[variant],
        SIZE_STYLES[size],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {loading ? (loadingLabel ?? "Saving...") : children}
    </button>
  );
}
