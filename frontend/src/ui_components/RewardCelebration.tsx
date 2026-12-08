import { ArrowRight, Home, Star } from "lucide-react";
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
  return (
    <section
      aria-label="Activity complete celebration"
      data-calm-static={calmMode ? "true" : "false"}
      className="mx-auto max-w-[600px] rounded-[var(--radius-card)] border-2 border-[var(--color-sage)] bg-[var(--color-surface)] p-8 text-center shadow-[var(--shadow-card)]"
    >
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)]">
        <Star
          size={40}
          strokeWidth={2.25}
          aria-hidden="true"
          className="text-[var(--color-amber)]"
        />
      </div>

      <h2 className="mt-5 font-child text-[1.75rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
        Well done! You earned a {rewardTitle}
      </h2>

      <p className="mt-3 inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-4 py-1.5 font-child text-[1.125rem] font-semibold text-[var(--color-amber-text)] tabular-nums">
        <Star
          size={18}
          strokeWidth={2.25}
          aria-hidden="true"
          className="text-[var(--color-amber)]"
        />
        +{pointsEarned} Stars
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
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
