import { Volume2 } from "lucide-react";

export interface HearItAgainButtonProps {
  onPlay: () => Promise<void> | void;
  isPlaying?: boolean;
  label?: string;
  disabled?: boolean;
}

export function HearItAgainButton({
  onPlay,
  isPlaying = false,
  label = "Hear It Again",
  disabled = false,
}: HearItAgainButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={isPlaying}
      data-touch-tier="child"
      onClick={() => void onPlay()}
      className={[
        "child-interactive inline-flex min-h-[64px] min-w-[64px] items-center justify-center gap-3 rounded-[var(--radius-button)] px-6 py-3.5 font-child text-[1.125rem] font-semibold leading-[1.25] transition-colors",
        "disabled:cursor-not-allowed disabled:border-[var(--color-border-decorative)] disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)] disabled:shadow-none",
        isPlaying
          ? "border-[3px] border-[var(--color-sky)] bg-[var(--color-sky-soft)] text-[var(--color-sky-text)]"
          : "border-2 border-[var(--color-sky-hover)] bg-[var(--color-sky)] text-[var(--color-on-accent)] shadow-[var(--shadow-tactile)] hover:bg-[var(--color-sky-hover)] active:translate-y-[2px] active:shadow-none [[data-calm-mode='true']_&]:active:translate-y-0",
      ].join(" ")}
    >
      <Volume2 size={24} strokeWidth={2.25} aria-hidden="true" />
      <span>{isPlaying ? "Playing..." : label}</span>
    </button>
  );
}
