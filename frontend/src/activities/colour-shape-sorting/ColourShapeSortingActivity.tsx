import { ArrowRight, CheckCircle2 } from "lucide-react";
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
  SORTING_ROUNDS_BY_DIFFICULTY,
  SORT_COLOURS,
  evaluateSortingRound,
  type SortColourId,
  type SortShapeId,
} from "./data";

const DEFAULT_IDLE_MESSAGE = "Look at the colour and shape, then tap the matching bin.";

interface ShapeSilhouetteProps {
  shapeId: SortShapeId;
  colourId: SortColourId;
  size: number;
}

function ShapeSilhouette({ shapeId, colourId, size }: ShapeSilhouetteProps) {
  const colour = SORT_COLOURS[colourId];

  return (
    <svg
      viewBox="0 0 100 100"
      width={size}
      height={size}
      aria-hidden="true"
      className="shrink-0 [[data-calm-mode='true']_&]:saturate-[0.65]"
    >
      {shapeId === "circle" ? (
        <circle
          cx="50"
          cy="50"
          r="34"
          fill={colour.fillHex}
          stroke="#182224"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ) : null}
      {shapeId === "square" ? (
        <rect
          x="18"
          y="18"
          width="64"
          height="64"
          rx="10"
          fill={colour.fillHex}
          stroke="#182224"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ) : null}
      {shapeId === "triangle" ? (
        <polygon
          points="50,14 86,82 14,82"
          fill={colour.fillHex}
          stroke="#182224"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ) : null}
      {shapeId === "star" ? (
        <polygon
          points="50,12 61,36 88,39 68,57 73,84 50,71 27,84 32,57 12,39 39,36"
          fill={colour.fillHex}
          stroke="#182224"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

export function ColourShapeSortingActivity({
  difficulty,
  preferences,
  onInteractionLatency,
  onComplete,
}: ActivityPluginProps) {
  const rounds = SORTING_ROUNDS_BY_DIFFICULTY[difficulty];
  const [roundIndex, setRoundIndex] = useState(0);
  const [retryCount, setRetryCount] = useState(0);
  const [isRoundSolved, setIsRoundSolved] = useState(false);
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
    setRetryCount(0);
    setIsRoundSolved(false);
    setFeedbackState("idle");
    setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
    setHighlightOptionId(undefined);
    attemptsCountRef.current = 0;
    startedAtRef.current = Date.now();
    latencyProbeRef.current.reset();
    pointerStartRef.current = null;
  }, [difficulty]);

  const round = rounds[roundIndex] ?? rounds[0]!;
  const isLastRound = roundIndex + 1 >= rounds.length;

  const capturePointerStart = () => {
    pointerStartRef.current = latencyProbeRef.current.markPointerDown();
  };

  const recordLatency = () => {
    const startMs = pointerStartRef.current ?? latencyProbeRef.current.markPointerDown();
    pointerStartRef.current = null;
    void latencyProbeRef.current.measureFeedback(startMs).then(onInteractionLatency);
  };

  const handleSelectBin = (binId: string) => {
    if (isRoundSolved) return;

    const evaluation = evaluateSortingRound(
      {
        targetBinId: round.item.targetBinId,
        targetLabel: round.item.label,
        retryCount,
      },
      { selectedBinId: binId },
    );

    attemptsCountRef.current += 1;

    if (evaluation.correct) {
      setIsRoundSolved(true);
      setFeedbackState("correct");
      setFeedbackMessage(`Well done! You sorted the ${round.item.label}.`);
      setHighlightOptionId(undefined);
      audioEngine.playCelebrationChime(preferences);
    } else {
      setFeedbackState(evaluation.highlightOptionId ? "hint" : "retry");
      setFeedbackMessage(
        evaluation.hintMessage ?? "Good try! Look at both colour and shape and try again.",
      );
      setHighlightOptionId(evaluation.highlightOptionId);
      setRetryCount((prev) => prev + 1);
    }

    recordLatency();
  };

  const handleReadPrompt = async () => {
    setIsReadingPrompt(true);
    try {
      await audioEngine.speak(
        `${round.prompt} The shape to sort is ${round.item.label}.`,
        preferences,
      );
    } finally {
      setIsReadingPrompt(false);
    }
  };

  const handleAdvanceRound = () => {
    if (!isLastRound) {
      setRoundIndex((prev) => prev + 1);
      setRetryCount(0);
      setIsRoundSolved(false);
      setFeedbackState("idle");
      setFeedbackMessage(DEFAULT_IDLE_MESSAGE);
      setHighlightOptionId(undefined);
      return;
    }

    const totalRounds = rounds.length;
    const totalAttempts = Math.max(totalRounds, attemptsCountRef.current);
    const accuracyPct = Math.round((totalRounds / totalAttempts) * 1000) / 10;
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
          <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-rail-surface)] px-3.5 py-1 font-child text-xs font-semibold text-[var(--color-rail-ink)] tabular-nums">
            Round {roundIndex + 1} of {rounds.length}
          </span>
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
        aria-label="Shape to sort"
        className="flex flex-col items-center rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-6 text-center shadow-[var(--shadow-card)]"
      >
        <p className="font-child text-sm font-semibold text-[var(--color-ink-muted)]">
          Shape to Sort
        </p>
        <div className="mt-3">
          <ShapeSilhouette
            shapeId={round.item.shapeId}
            colourId={round.item.colourId}
            size={120}
          />
        </div>
        <p className="mt-3 font-display text-[1.5rem] font-extrabold text-[var(--color-ink)]">
          {round.item.label}
        </p>
      </section>

      <section aria-label="Sorting bins" className="space-y-3">
        <h3 className="font-child text-[1.125rem] font-semibold text-[var(--color-ink)]">
          Tap the Matching Bin
        </h3>
        <div
          className={
            round.bins.length === 2
              ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
              : "grid grid-cols-1 gap-4 sm:grid-cols-3"
          }
        >
          {round.bins.map((bin) => {
            const isHinted = highlightOptionId === bin.id;
            const isMatched = isRoundSolved && bin.id === round.item.targetBinId;

            return (
              <button
                key={bin.id}
                type="button"
                disabled={isRoundSolved}
                data-touch-tier="option"
                data-bin-id={bin.id}
                onPointerDown={capturePointerStart}
                onClick={() => handleSelectBin(bin.id)}
                className={[
                  "child-interactive relative flex min-h-[120px] min-w-[140px] cursor-pointer flex-col items-center justify-center gap-2.5 rounded-[var(--radius-card)] p-5 shadow-[var(--shadow-card)] transition-colors",
                  "active:translate-y-[2px] active:shadow-none",
                  "[[data-calm-mode='true']_&]:active:translate-y-0 [[data-calm-mode='true']_&]:active:border-[3px] [[data-calm-mode='true']_&]:active:border-[var(--color-border-strong)]",
                  "disabled:cursor-not-allowed disabled:shadow-none disabled:active:translate-y-0",
                  isMatched
                    ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : isHinted
                      ? "border-[3px] border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                      : isRoundSolved
                        ? "border-2 border-[var(--color-border-decorative)] bg-[var(--color-disabled-bg)] text-[var(--color-disabled-text)]"
                        : "border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-warm)]",
                ].join(" ")}
              >
                {isHinted && !isMatched ? (
                  <span className="absolute right-3 top-3 inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    Hint
                  </span>
                ) : null}
                {isMatched ? (
                  <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-surface)] px-2.5 py-0.5 font-child text-xs font-semibold text-[var(--color-sage-text)]">
                    <CheckCircle2 size={14} strokeWidth={2.25} aria-hidden="true" />
                    Sorted
                  </span>
                ) : null}
                <ShapeSilhouette shapeId={bin.shapeId} colourId={bin.colourId} size={64} />
                <span className="font-child text-[1.125rem] font-semibold leading-[1.3]">
                  {bin.label}
                </span>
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
            {isLastRound ? "Finish & Collect Star" : "Next Shape"}
            <ArrowRight size={22} strokeWidth={2.25} aria-hidden="true" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
