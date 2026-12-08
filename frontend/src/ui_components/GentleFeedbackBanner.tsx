import { CheckCircle2, Lightbulb, Sparkles } from "lucide-react";

export type GentleFeedbackState = "idle" | "retry" | "hint" | "correct";

export interface GentleFeedbackBannerProps {
  state: GentleFeedbackState;
  message?: string;
}

const DEFAULT_COPY: Record<GentleFeedbackState, string> = {
  idle: "Take your time. Tap an answer when you are ready.",
  retry: "Good try! Let's listen and try again.",
  hint: "Good try! Look at the green hint and try once more.",
  correct: "Well done!",
};

export function GentleFeedbackBanner({ state, message }: GentleFeedbackBannerProps) {
  const copy = message ?? DEFAULT_COPY[state];

  let surfaceClasses =
    "border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)]";
  let icon = (
    <Sparkles
      size={22}
      strokeWidth={2.25}
      aria-hidden="true"
      className="shrink-0 text-[var(--color-primary-text)]"
    />
  );

  if (state === "retry") {
    surfaceClasses =
      "border-2 border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] text-[var(--color-terracotta-text)]";
    icon = (
      <Sparkles
        size={22}
        strokeWidth={2.25}
        aria-hidden="true"
        className="shrink-0 text-[var(--color-terracotta)]"
      />
    );
  } else if (state === "hint") {
    surfaceClasses =
      "border-2 border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] text-[var(--color-terracotta-text)]";
    icon = (
      <Lightbulb
        size={22}
        strokeWidth={2.25}
        aria-hidden="true"
        className="shrink-0 text-[var(--color-terracotta)]"
      />
    );
  } else if (state === "correct") {
    surfaceClasses =
      "border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]";
    icon = (
      <CheckCircle2
        size={22}
        strokeWidth={2.25}
        aria-hidden="true"
        className="shrink-0 text-[var(--color-sage)]"
      />
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex min-h-[72px] items-center gap-3 rounded-[var(--radius-button)] px-5 py-3.5 font-child text-[1.125rem] font-semibold leading-[1.35] ${surfaceClasses}`}
    >
      {icon}
      <span>{copy}</span>
    </div>
  );
}
