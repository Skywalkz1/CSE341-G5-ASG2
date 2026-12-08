import { Leaf } from "lucide-react";

export interface CalmModeToggleProps {
  calmMode: boolean;
  onToggle: () => void;
  className?: string;
}

export function CalmModeToggle({ calmMode, onToggle, className = "" }: CalmModeToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={calmMode}
      onClick={onToggle}
      data-touch-tier="floor"
      className={[
        "child-interactive inline-flex min-h-[48px] min-w-[48px] items-center gap-2.5 rounded-[var(--radius-pill)] border-2 px-4 py-2 text-sm font-semibold transition-colors",
        calmMode
          ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
          : "border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-muted)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <Leaf size={20} strokeWidth={2.25} aria-hidden="true" />
      <span>{calmMode ? "Calm Mode: On" : "Calm Mode: Off"}</span>
    </button>
  );
}
