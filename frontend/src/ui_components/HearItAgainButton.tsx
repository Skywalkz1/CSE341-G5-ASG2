import { Volume2 } from "lucide-react";
import { useRef } from "react";
import { gsap, useGSAP } from "../lib/gsap";
import { useMotionAllowed } from "../lib/useMotionAllowed";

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
  const buttonRef = useRef<HTMLButtonElement>(null);
  const motionAllowed = useMotionAllowed();

  const { contextSafe } = useGSAP(
    () => {
      if (!motionAllowed || !isPlaying) return;

      gsap.to("[data-gsap='audio-icon']", {
        scale: 1.14,
        duration: 0.55,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    },
    { scope: buttonRef, dependencies: [motionAllowed, isPlaying], revertOnUpdate: true },
  );

  const handlePress = contextSafe((el: HTMLButtonElement) => {
    if (!motionAllowed || disabled) return;
    gsap.to(el, { scale: 0.975, duration: 0.1, ease: "power2.out", overwrite: "auto" });
  });

  const handleRelease = contextSafe((el: HTMLButtonElement) => {
    if (!motionAllowed) return;
    gsap.to(el, {
      scale: 1,
      duration: 0.16,
      ease: "power2.out",
      overwrite: "auto",
      clearProps: "transform",
    });
  });

  return (
    <button
      ref={buttonRef}
      type="button"
      disabled={disabled}
      aria-pressed={isPlaying}
      data-touch-tier="child"
      onClick={() => void onPlay()}
      onPointerDown={(e) => handlePress(e.currentTarget)}
      onPointerUp={(e) => handleRelease(e.currentTarget)}
      onPointerLeave={(e) => handleRelease(e.currentTarget)}
      className={[
        "child-interactive inline-flex min-h-[64px] min-w-[64px] items-center justify-center gap-3 rounded-[var(--radius-button)] px-6 py-3.5 font-child text-[1.125rem] font-semibold leading-[1.25] transition-colors",
        "disabled:cursor-not-allowed disabled:border-[var(--color-border-decorative)] disabled:bg-[var(--color-disabled-bg)] disabled:text-[var(--color-disabled-text)] disabled:shadow-none",
        isPlaying
          ? "border-[3px] border-[var(--color-sky)] bg-[var(--color-sky-soft)] text-[var(--color-sky-text)]"
          : "border-2 border-[var(--color-sky-hover)] bg-[var(--color-sky)] text-[var(--color-on-accent)] shadow-[var(--shadow-tactile)] hover:bg-[var(--color-sky-hover)] active:translate-y-[2px] active:shadow-none [[data-calm-mode='true']_&]:active:translate-y-0",
      ].join(" ")}
    >
      <span data-gsap="audio-icon" className="inline-flex shrink-0">
        <Volume2 size={24} strokeWidth={2.25} aria-hidden="true" />
      </span>
      <span>{isPlaying ? "Playing..." : label}</span>
    </button>
  );
}
