import { ArrowRight, Home, Star } from "lucide-react";
import { useRef } from "react";
import { gsap, useGSAP } from "../lib/gsap";
import { useMotionAllowed } from "../lib/useMotionAllowed";
import { Button } from "./Button";

export interface RewardCelebrationProps {
  rewardTitle: string;
  pointsEarned: number;
  calmMode: boolean;
  hasNextActivity: boolean;
  onNext: () => void;
  onBackToBoard: () => void;
}

export function RewardCelebration({
  rewardTitle,
  pointsEarned,
  calmMode,
  hasNextActivity,
  onNext,
  onBackToBoard,
}: RewardCelebrationProps) {
  const containerRef = useRef<HTMLElement>(null);
  const motionAllowed = useMotionAllowed(calmMode);

  useGSAP(
    () => {
      if (!motionAllowed) return;

      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      tl.from("[data-gsap='reward-star']", {
        scale: 0.85,
        autoAlpha: 0.01,
        duration: 0.48,
        ease: "back.out(1.4)",
        clearProps: "transform,opacity,visibility",
      })
        .from(
          "[data-gsap='reward-headline']",
          {
            y: 12,
            autoAlpha: 0.01,
            duration: 0.36,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.24",
        )
        .from(
          "[data-gsap='reward-points']",
          {
            y: 10,
            scale: 0.94,
            autoAlpha: 0.01,
            duration: 0.34,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.18",
        )
        .from(
          "[data-gsap='reward-actions']",
          {
            y: 10,
            autoAlpha: 0.01,
            duration: 0.32,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.16",
        );
    },
    { scope: containerRef, dependencies: [motionAllowed], revertOnUpdate: true },
  );

  return (
    <section
      ref={containerRef}
      aria-label="Activity complete celebration"
      data-calm-static={calmMode ? "true" : "false"}
      className="mx-auto max-w-[620px] rounded-[var(--radius-card)] border-2 border-[var(--color-sage)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]"
    >
      <img
        data-gsap="reward-star"
        src="/illustrations/reward-star.svg"
        alt="Earned gold star medallion"
        width={104}
        height={104}
        className="mx-auto h-26 w-26 rounded-[var(--radius-card)]"
      />

      <h2
        data-gsap="reward-headline"
        className="mt-5 font-display text-[1.75rem] font-extrabold leading-[1.25] text-[var(--color-ink)]"
      >
        Well done! You earned a {rewardTitle}
      </h2>

      <p
        data-gsap="reward-points"
        className="mt-3 inline-flex items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-4 py-1.5 font-child text-[1.125rem] font-semibold text-[var(--color-amber-text)] tabular-nums"
      >
        <Star
          size={18}
          strokeWidth={2.25}
          aria-hidden="true"
          className="text-[var(--color-amber)]"
        />
        +{pointsEarned} Stars
      </p>

      <div
        data-gsap="reward-actions"
        className="mt-8 flex flex-wrap items-center justify-center gap-4"
      >
        {hasNextActivity ? (
          <Button size="child" variant="primary" onClick={onNext}>
            Next Activity
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        ) : null}
        <Button
          size="child"
          variant={hasNextActivity ? "secondary" : "primary"}
          onClick={onBackToBoard}
        >
          <Home size={22} strokeWidth={2.25} aria-hidden="true" />
          Back to Board
        </Button>
      </div>
    </section>
  );
}
