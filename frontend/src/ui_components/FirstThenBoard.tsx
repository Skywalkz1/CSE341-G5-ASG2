import type { ActivityType, ScheduleAssignmentDTO } from "@bijak-ppdk/shared";
import { ArrowDown, ArrowRight, CheckCircle2, Play, Star } from "lucide-react";
import { useRef } from "react";
import { gsap, useGSAP } from "../lib/gsap";
import { useMotionAllowed } from "../lib/useMotionAllowed";
import { Button } from "./Button";

export interface FirstThenBoardProps {
  assignments: readonly ScheduleAssignmentDTO[];
  onStartActivity: (assignment: ScheduleAssignmentDTO) => void;
  onViewRewards: () => void;
  /** Set to false when a parent page (e.g. ChildHomePage) sequences the entrance timeline. */
  animateEntrance?: boolean;
}

export function getActivityIllustration(activityType: ActivityType): { src: string; alt: string } {
  switch (activityType) {
    case "SOUND_MATCHING":
      return {
        src: "/illustrations/activity-sound.svg",
        alt: "Singing storybook bird with musical notes",
      };
    case "DAILY_LIVING":
      return {
        src: "/illustrations/activity-daily.svg",
        alt: "Morning cup, toothbrush, and water droplets",
      };
    case "MONEY_SHOPPING":
      return {
        src: "/illustrations/activity-money.svg",
        alt: "Woven shopping basket with Malaysian Ringgit coins and note",
      };
    case "EMOTION_MATCHING":
      return { src: "/illustrations/activity-emotion.svg", alt: "Warm smiling sun face card" };
    case "COLOUR_SHAPE_SORTING":
      return {
        src: "/illustrations/activity-sorting.svg",
        alt: "Wooden Montessori shape sorting blocks",
      };
  }
}

function formatDifficulty(level: ScheduleAssignmentDTO["difficultyLevel"]): string {
  if (level === "EASY") return "Easy";
  if (level === "MEDIUM") return "Medium";
  return "Hard";
}

export function FirstThenBoard({
  assignments,
  onStartActivity,
  onViewRewards,
  animateEntrance = true,
}: FirstThenBoardProps) {
  const boardRef = useRef<HTMLElement>(null);
  const motionAllowed = useMotionAllowed();

  const sorted = [...assignments].sort((a, b) => a.scheduleOrder - b.scheduleOrder);
  const completedCount = sorted.filter((item) => item.isCompleted).length;
  const remaining = sorted.filter((item) => !item.isCompleted);
  const firstItem = remaining[0];
  const thenItem = remaining[1];
  const firstAssignmentId = firstItem?.assignmentId ?? "all-done";

  const { contextSafe } = useGSAP(
    () => {
      if (!motionAllowed || !animateEntrance) return;

      const tl = gsap.timeline({ defaults: { ease: "power2.out" } });
      if (!firstItem) {
        tl.from("[data-gsap='ft-all-done-star']", {
          scale: 0.85,
          autoAlpha: 0.01,
          duration: 0.45,
          ease: "back.out(1.2)",
          clearProps: "transform,opacity,visibility",
        });
        return;
      }

      tl.from("[data-gsap='ft-first']", {
        y: 14,
        scale: 0.98,
        autoAlpha: 0.01,
        duration: 0.4,
        clearProps: "transform,opacity,visibility",
      })
        .from(
          "[data-gsap='ft-arrow']",
          {
            x: -6,
            scale: 0.92,
            autoAlpha: 0.01,
            duration: 0.28,
            clearProps: "opacity,visibility",
          },
          "-=0.2",
        )
        .to(
          "[data-gsap='ft-arrow']",
          {
            x: 4,
            duration: 0.2,
            ease: "power2.inOut",
            yoyo: true,
            repeat: 1,
            clearProps: "transform",
          },
          "-=0.05",
        )
        .from(
          "[data-gsap='ft-then']",
          {
            y: 14,
            scale: 0.98,
            autoAlpha: 0.01,
            duration: 0.38,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.22",
        );

      if (sorted.length > 0) {
        tl.from(
          "[data-gsap='ft-trail-pill']",
          {
            y: 8,
            autoAlpha: 0.01,
            duration: 0.28,
            stagger: 0.05,
            clearProps: "transform,opacity,visibility",
          },
          "-=0.18",
        );
      }
    },
    {
      scope: boardRef,
      dependencies: [motionAllowed, animateEntrance, firstAssignmentId],
      revertOnUpdate: true,
    },
  );

  const handleCardHover = contextSafe((el: HTMLElement) => {
    if (!motionAllowed) return;
    gsap.to(el, { y: -2, scale: 1.008, duration: 0.2, ease: "power2.out", overwrite: "auto" });
  });

  const handleButtonHover = contextSafe((el: HTMLElement) => {
    if (!motionAllowed) return;
    gsap.to(el, { scale: 1.015, duration: 0.18, ease: "power2.out", overwrite: "auto" });
  });

  const handlePress = contextSafe((el: HTMLElement) => {
    if (!motionAllowed) return;
    gsap.to(el, { scale: 0.98, y: 1, duration: 0.1, ease: "power2.out", overwrite: "auto" });
  });

  const handleRest = contextSafe((el: HTMLElement) => {
    if (!motionAllowed) return;
    gsap.to(el, {
      scale: 1,
      y: 0,
      duration: 0.18,
      ease: "power2.out",
      overwrite: "auto",
      clearProps: "transform",
    });
  });

  if (!firstItem) {
    return (
      <section
        ref={boardRef}
        data-gsap="ft-all-done"
        aria-label="First-Then learning board"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] p-8 text-center shadow-[var(--shadow-card)] transition-colors"
      >
        <img
          data-gsap="ft-all-done-star"
          src="/illustrations/reward-star.svg"
          alt="Gold star medallion surrounded by green leaves"
          width={104}
          height={104}
          className="mx-auto h-26 w-26 rounded-[var(--radius-card)]"
        />
        <h2 className="mt-4 font-display text-[1.75rem] font-extrabold leading-[1.3] text-[var(--color-sage-text)]">
          You finished today&apos;s board!
        </h2>
        <p className="mx-auto mt-2 max-w-[46ch] font-child text-base text-[var(--color-ink)]">
          Every activity on your board is complete. Visit your star shelf to see what you collected.
        </p>
        <div className="mt-6 flex justify-center">
          <Button
            size="child"
            variant="sage"
            onClick={onViewRewards}
            onPointerEnter={(e) => handleButtonHover(e.currentTarget)}
            onPointerLeave={(e) => handleRest(e.currentTarget)}
            onPointerDown={(e) => handlePress(e.currentTarget)}
            onPointerUp={(e) => handleRest(e.currentTarget)}
          >
            <Star size={22} strokeWidth={2.25} aria-hidden="true" />
            See My Stars
          </Button>
        </div>
      </section>
    );
  }

  const firstArt = getActivityIllustration(firstItem.activity.activityType);
  const thenArt = thenItem ? getActivityIllustration(thenItem.activity.activityType) : null;

  return (
    <section
      ref={boardRef}
      aria-label="First-Then learning board"
      className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] p-5 transition-colors sm:p-6"
    >
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-[minmax(0,1.28fr)_auto_minmax(0,1fr)] sm:gap-5">
        {/* FIRST slot — primary Montessori activity card */}
        <article
          data-gsap="ft-first"
          aria-label={`First activity: ${firstItem.activity.title}`}
          onPointerEnter={(e) => handleCardHover(e.currentTarget)}
          onPointerLeave={(e) => handleRest(e.currentTarget)}
          className="flex flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--color-border-decorative)] bg-[var(--color-primary-soft)] px-6 py-3">
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-primary)] px-3.5 py-1 font-child text-xs font-bold tracking-wider text-[var(--color-on-accent)]">
              FIRST
            </span>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-surface)] px-3 py-0.5 font-child text-xs font-semibold text-[var(--color-primary-text)]">
                {formatDifficulty(firstItem.difficultyLevel)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3 py-0.5 font-child text-xs font-semibold text-[var(--color-amber-text)] tabular-nums">
                <Star
                  size={13}
                  strokeWidth={2.25}
                  aria-hidden="true"
                  className="text-[var(--color-amber)]"
                />
                +{firstItem.activity.defaultPoints}
              </span>
            </div>
          </div>

          <div className="flex flex-1 flex-col justify-between p-6">
            <div className="flex items-start gap-5">
              <img
                src={firstArt.src}
                alt={firstArt.alt}
                width={96}
                height={96}
                className="h-24 w-24 shrink-0 rounded-[var(--radius-button)]"
              />
              <div>
                <h2 className="font-child text-[1.5rem] font-semibold leading-[1.25] text-[var(--color-ink)]">
                  {firstItem.activity.title}
                </h2>
                {firstItem.activity.description ? (
                  <p className="mt-2 font-child text-base leading-[1.45] text-[var(--color-ink-muted)]">
                    {firstItem.activity.description}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-6">
              <Button
                size="child"
                variant="primary"
                className="w-full"
                onClick={() => onStartActivity(firstItem)}
                onPointerEnter={(e) => handleButtonHover(e.currentTarget)}
                onPointerLeave={(e) => handleRest(e.currentTarget)}
                onPointerDown={(e) => handlePress(e.currentTarget)}
                onPointerUp={(e) => handleRest(e.currentTarget)}
              >
                <Play size={22} strokeWidth={2.25} aria-hidden="true" />
                Start Activity
              </Button>
            </div>
          </div>
        </article>

        {/* Sunlit Amber Directional Medallion */}
        <div className="flex items-center justify-center" aria-hidden="true">
          <div
            data-gsap="ft-arrow"
            className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber-text)] shadow-[var(--shadow-card)]"
          >
            <ArrowRight size={24} strokeWidth={2.5} className="hidden sm:block" />
            <ArrowDown size={24} strokeWidth={2.5} className="sm:hidden" />
          </div>
        </div>

        {/* THEN slot — rich sunlit buttercream preview card */}
        <article
          data-gsap="ft-then"
          aria-label={
            thenItem
              ? `Then next activity: ${thenItem.activity.title}`
              : "Then reward: Earn Your Star!"
          }
          className="flex flex-col justify-between rounded-[var(--radius-card)] border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)] p-6 shadow-[var(--shadow-card)]"
        >
          <div>
            <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-surface)] px-3.5 py-1 font-child text-xs font-bold tracking-wider text-[var(--color-amber-text)]">
              THEN
            </span>

            {thenItem && thenArt ? (
              <div className="mt-5 flex items-start gap-4">
                <img
                  src={thenArt.src}
                  alt={thenArt.alt}
                  width={76}
                  height={76}
                  className="h-[76px] w-[76px] shrink-0 rounded-[var(--radius-button)]"
                />
                <div>
                  <h3 className="font-child text-[1.25rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
                    {thenItem.activity.title}
                  </h3>
                  <p className="mt-1 font-child text-sm font-semibold text-[var(--color-amber-text)]">
                    Next up · {formatDifficulty(thenItem.difficultyLevel)}
                  </p>
                  {thenItem.activity.description ? (
                    <p className="mt-2 font-child text-sm leading-[1.45] text-[var(--color-ink)]">
                      {thenItem.activity.description}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-4">
                <img
                  src="/illustrations/reward-star.svg"
                  alt="Gold star reward medallion"
                  width={76}
                  height={76}
                  className="h-[76px] w-[76px] shrink-0 rounded-[var(--radius-button)]"
                />
                <div>
                  <h3 className="font-child text-[1.25rem] font-semibold leading-[1.3] text-[var(--color-amber-text)]">
                    Earn Your Star!
                  </h3>
                  <p className="mt-1 font-child text-sm leading-[1.45] text-[var(--color-ink)]">
                    Finish this activity to complete today&apos;s board.
                  </p>
                </div>
              </div>
            )}
          </div>

          <p className="mt-6 inline-flex items-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-surface)] px-3.5 py-2.5 font-child text-sm font-semibold text-[var(--color-amber-text)] tabular-nums">
            <Star
              size={16}
              strokeWidth={2.25}
              aria-hidden="true"
              className="shrink-0 text-[var(--color-amber)]"
            />
            <span>+{firstItem.activity.defaultPoints} Stars when you finish First</span>
          </p>
        </article>
      </div>

      {/* Tactile Classroom Progress Trail */}
      {sorted.length > 0 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--color-border-decorative)] pt-4">
          <ol aria-label="Board progress" className="flex flex-wrap items-center gap-3">
            {sorted.map((item, idx) => (
              <li
                key={item.assignmentId}
                data-gsap="ft-trail-pill"
                className={[
                  "inline-flex items-center gap-2 rounded-[var(--radius-pill)] border-2 px-3.5 py-1.5 font-child text-sm font-semibold",
                  item.isCompleted
                    ? "border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : item.assignmentId === firstItem.assignmentId
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-accent)]"
                      : "border-[var(--color-border-decorative)] bg-[var(--color-surface)] text-[var(--color-ink-muted)]",
                ].join(" ")}
              >
                {item.isCompleted ? (
                  <CheckCircle2 size={16} strokeWidth={2.25} aria-hidden="true" />
                ) : (
                  <span className="tabular-nums">{idx + 1}.</span>
                )}
                <span>{item.activity.title}</span>
              </li>
            ))}
          </ol>
          <span className="rounded-[var(--radius-pill)] bg-[var(--color-surface)] px-3.5 py-1.5 font-child text-sm font-semibold text-[var(--color-ink)] tabular-nums">
            {completedCount} of {sorted.length} done
          </span>
        </div>
      ) : null}
    </section>
  );
}
