import { CheckCircle2 } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
  selected?: boolean;
  hinted?: boolean;
  completed?: boolean;
  children: ReactNode;
}

export function Card({
  interactive = false,
  selected = false,
  hinted = false,
  completed = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  let stateClasses = "border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]";
  if (interactive) {
    stateClasses =
      "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-muted)]";
  }
  if (completed) {
    stateClasses = "border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)]";
  }
  if (hinted) {
    stateClasses =
      "border-[3px] border-[var(--color-sage)] bg-[var(--color-surface)] scale-[1.03] [[data-calm-mode='true']_&]:scale-100";
  }
  if (selected) {
    stateClasses = "border-[3px] border-[var(--color-primary)] bg-[var(--color-primary-soft)]";
  }

  return (
    <div
      className={[
        "relative rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] transition-colors",
        stateClasses,
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...rest}
    >
      {selected ? (
        <span
          aria-hidden="true"
          className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--color-on-accent)]"
        >
          <CheckCircle2 size={16} strokeWidth={2.25} aria-hidden="true" />
          Selected
        </span>
      ) : null}
      {hinted && !selected ? (
        <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-sage-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--color-sage-text)] border border-[var(--color-sage)]">
          Hint
        </span>
      ) : null}
      {children}
    </div>
  );
}
