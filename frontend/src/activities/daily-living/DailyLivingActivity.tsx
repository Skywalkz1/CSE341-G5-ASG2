import { ArrowRight, CheckCircle2, ListChecks } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createLatencyProbe } from "../../lib/latencyProbe";
import { audioEngine } from "../../ui_components/AudioEngine";
import { Button } from "../../ui_components/Button";
import {
  GentleFeedbackBanner,
  type GentleFeedbackState,
} from "../../ui_components/GentleFeedbackBanner";
import { HearItAgainButton } from "../../ui_components/HearItAgainButton";
import type { ActivityPluginProps } from "../types";
import {
  DAILY_LIVING_ROUNDS_BY_DIFFICULTY,
  evaluateDailyLivingStep,
  getRoutineStepById,
  type RoutineStepDescriptor,
} from "./data";

const DEFAULT_IDLE_MESSAGE = "Tap the card that goes into Step 1.";

export function DailyLivingActivity({
  difficulty,
  preferences,
  onInteractionLatency,
  onComplete,
}: ActivityPluginProps) {
  const rounds = DAILY_LIVING_ROUNDS_BY_DIFFICULTY[difficulty];
  const [roundIndex, setRoundIndex] = useState(0);
  const [placedCount, setPlacedCount] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [feedbackState, setFeedbackState] = useState<GentleFeedbackState>("idle");
  const [feedbackMessage, setFeedbackMessage] = useState(DEFAULT_IDLE_MESSAGE);
  const [highlightOptionId, setHighlightOptionId] = useState<string | undefined>(undefined);
  const [isReadingPrompt, setIsReadingPrompt] = useState(false);

  const attemptsCountRef = useRef(0);
  const startedAtRef = useRef(Date.now());
  const latencyProbeRef = useRef(createLatencyProbe());
  const pointerStartRef = useRef<number | null>(null);

  useEffect(() => {
    setRoundIndex(0);
    setPlacedCount(0);
    setRetryCount(0);
    setFeedbackState("idle");
    setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
    setHighlightOptionId(undefined);
    attemptsCountRef.current = 0;
    startedAtRef.current = Date.now();
    latencyProbeRef.current.reset();
    pointerStartRef.current = null;
  }, [difficulty]);

  const round = rounds[roundIndex] ?? rounds[0]!;
  const totalStepsInRound = round.orderedStepIds.length;
  const isRoundSolved = placedCount >= totalStepsInRound;
  const isLastRound = roundIndex + 1 >= rounds.length;
  const expectedStepId = round.orderedStepIds[placedCount];

  const cards = round.cardOrderIds
    .map((id) => getRoutineStepById(id))
    .filter((item): item is RoutineStepDescriptor => item !== undefined);

  const placedStepSet = new Set<string>(round.orderedStepIds.slice(0, placedCount));

  const capturePointerStart = () => {
    pointerStartRef.current = latencyProbeRef.current.markPointerDown();
  };

  const recordLatency = () => {
    const startMs = pointerStartRef.current ?? latencyProbeRef.current.markPointerDown();
    pointerStartRef.current = null;
    void latencyProbeRef.current.measureFeedback(startMs).then(onInteractionLatency);
  };

  const handleReadPrompt = async () => {
    setIsReadingPrompt(true);
    try {
      const spoken = isRoundSolved
        ? `Yay! Good job! ${round.routineTitle} is all done!`
        : `Hi friend! Let's do ${round.routineTitle} together! ${round.prompt} Can you tap Step ${placedCount + 1}?`;
      await audioEngine.speak(spoken, preferences);
    } finally {
      setIsReadingPrompt(false);
    }
  };

  const handleSelectStep = (stepId: string) => {
    if (isRoundSolved || !expectedStepId || placedStepSet.has(stepId)) return;

    const evaluation = evaluateDailyLivingStep(
      { expectedStepId, retryCount },
      { selectedStepId: stepId },
    );

    attemptsCountRef.current += 1;

    if (evaluation.correct) {
      const nextPlacedCount = placedCount + 1;
      const stepMeta = getRoutineStepById(stepId);
      setPlacedCount(nextPlacedCount);
      setRetryCount(0);
      setHighlightOptionId(undefined);
      setFeedbackState("correct");

      if (nextPlacedCount >= totalStepsInRound) {
        setFeedbackMessage(`Well done! You completed all steps for ${round.routineTitle}.`);
        audioEngine.playCelebrationChime(preferences);
      } else {
        setFeedbackMessage(
          `Great job on ${stepMeta?.label ?? "that step"}! Now tap Step ${nextPlacedCount + 1}.`,
        );
      }
    } else {
      setFeedbackState(evaluation.highlightOptionId ? "hint" : "retry");
      setFeedbackMessage(
        evaluation.hintMessage ?? "Good try! Think about which step comes next.",
      );
      setHighlightOptionId(evaluation.highlightOptionId);
      setRetryCount((prev) => prev + 1);
    }

    recordLatency();
  };

  const handleAdvanceRound = () => {
    if (!isLastRound) {
      setRoundIndex((prev) => prev + 1);
      setPlacedCount(0);
      setRetryCount(0);
      setFeedbackState("idle");
      setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
      setHighlightOptionId(undefined);
      return;
    }

    const totalRequiredSteps = rounds.reduce((sum, r) => sum + r.orderedStepIds.length, 0);
    const totalAttempts = Math.max(totalRequiredSteps, attemptsCountRef.current);
    const accuracyPct = Math.round((totalRequiredSteps / totalAttempts) * 1000) / 10;
    const score = Math.round(accuracyPct);
    const durationMs = Math.max(1, Date.now() - startedAtRef.current);

    onComplete({
      correct: true,
      isActivityComplete: true,
      score,
      accuracyPct,
      attemptsCount: totalAttempts,
      durationMs,
      feedbackLatencyP95Ms: latencyProbeRef.current.getP95Ms(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] bg-[var(--color-rail)] p-5 text-[var(--color-rail-ink)] shadow-[var(--shadow-card)] sm:p-6">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)] tabular-nums">
              Round {roundIndex + 1} of {rounds.length}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)]">
              <ListChecks size={14} strokeWidth={2.25} aria-hidden="true" />
              {round.routineTitle}
            </span>
          </div>
          <h2 className="font-child text-[1.375rem] font-semibold leading-[1.3] text-[var(--color-rail-ink)]">
            {round.prompt}
          </h2>
        </div>

        <HearItAgainButton
          isPlaying={isReadingPrompt}
          onPlay={handleReadPrompt}
          disabled={!preferences.textToSpeech}
        />
      </div>

      <GentleFeedbackBanner state={feedbackState} message={feedbackMessage} />

      <section
        aria-label="Routine step slots"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] p-5"
      >
        <h3 className="mb-3 font-child text-base font-semibold text-[var(--color-ink)]">
          Routine Order ({placedCount} of {totalStepsInRound} placed)
        </h3>
        <ol
          className={
            totalStepsInRound === 3
              ? "grid grid-cols-1 gap-4 sm:grid-cols-3"
              : "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          }
        >
          {round.orderedStepIds.map((stepId, index) => {
            const isCompletedSlot = index < placedCount;
            const isActiveSlot = index === placedCount && !isRoundSolved;
            const stepMeta = getRoutineStepById(stepId);

            return (
              <li
                key={stepId}
                className={[
                  "flex min-h-[96px] items-center gap-3 rounded-[var(--radius-button)] p-3.5 font-child",
                  isCompletedSlot
                    ? "border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : isActiveSlot
                      ? "border-[3px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
                      : "border-2 border-dashed border-[var(--color-border-decorative)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]",
                ].join(" ")}
              >
                {isCompletedSlot && stepMeta ? (
                  <>
                    <img
                      src={stepMeta.imageSrc}
                      alt=""
                      aria-hidden="true"
                      width={52}
                      height={52}
                      className="h-[52px] w-[52px] shrink-0 rounded-[var(--radius-input)]"
                    />
                    <div className="min-w-0">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold">
                        <CheckCircle2 size={15} strokeWidth={2.25} aria-hidden="true" />
                        Step {index + 1}
                      </span>
                      <p className="truncate text-sm font-semibold">{stepMeta.label}</p>
                    </div>
                  </>
                ) : (
                  <div className="space-y-0.5">
                    <span className="text-xs font-semibold uppercase tracking-wide">
                      Step {index + 1}
                    </span>
                    <p className="text-sm font-semibold">
                      {isActiveSlot ? "Tap next card below" : "Waiting"}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-label="Routine step choices" className="space-y-3">
        <h3 className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
          Tap the Next Step
        </h3>
        <div
          className={
            cards.length === 3
              ? "grid grid-cols-1 gap-4 sm:grid-cols-3"
              : "grid grid-cols-1 gap-4 sm:grid-cols-2"
          }
        >
          {cards.map((step) => {
            const isPlaced = placedStepSet.has(step.id);
            const isHinted = highlightOptionId === step.id && !isPlaced;
            const placedNumber = isPlaced ? round.orderedStepIds.indexOf(step.id) + 1 : null;

            return (
              <button
                key={step.id}
                type="button"
                disabled={isPlaced || isRoundSolved}
                data-touch-tier="option"
                onPointerDown={capturePointerStart}
                onClick={() => handleSelectStep(step.id)}
                className={[
                  "child-interactive relative flex min-h-[136px] min-w-[120px] cursor-pointer flex-col items-center justify-center gap-3 rounded-[var(--radius-card)] p-5 font-child text-[1.25rem] font-semibold leading-[1.3] shadow-[var(--shadow-card)] transition-colors",
                  "active:translate-y-[2px] active:shadow-none",
                  "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                  "disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0",
                  isPlaced || isHinted
                    ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)]",
                ].join(" ")}
              >
                {isHinted ? (
                  <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    Hint
                  </span>
                ) : null}

                {placedNumber !== null ? (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    <CheckCircle2 size={14} strokeWidth={2.25} aria-hidden="true" />
                    Step {placedNumber}
                  </span>
                ) : null}

                <img
                  src={step.imageSrc}
                  alt=""
                  aria-hidden="true"
                  width={84}
                  height={84}
                  className="h-[84px] w-[84px] rounded-[var(--radius-button)]"
                />

                <span>{step.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {isRoundSolved ? (
        <div className="flex flex-wrap items-center gap-4">
          <Button
            variant="sage"
            size="child"
            onClick={handleAdvanceRound}
            className="cursor-pointer"
          >
            {isLastRound ? "Finish & Collect Star" : "Next Routine"}
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
