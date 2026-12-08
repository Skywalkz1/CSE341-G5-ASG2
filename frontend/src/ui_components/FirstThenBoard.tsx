import type { ActivityType, ScheduleAssignmentDTO } from "@bijak-ppdk/shared";
import {
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Coins,
  ListChecks,
  Play,
  Shapes,
  Smile,
  Star,
  Volume2,
} from "lucide-react";
import { Button } from "./Button";

export interface FirstThenBoardProps {
  assignments: readonly ScheduleAssignmentDTO[];
  onStartActivity: (assignment: ScheduleAssignmentDTO) => void;
  onViewRewards: () => void;
}

function ActivityGlyph({ activityType }: { activityType: ActivityType }) {
  const props = { size: 32, strokeWidth: 2.25, "aria-hidden": true as const };
  switch (activityType) {
    case "SOUND_MATCHING":
      return <Volume2 {...props} className="text-[var(--color-sky-text)]" />;
    case "DAILY_LIVING":
      return <ListChecks {...props} className="text-[var(--color-sage-text)]" />;
    case "MONEY_SHOPPING":
      return <Coins {...props} className="text-[var(--color-amber-text)]" />;
    case "EMOTION_MATCHING":
      return <Smile {...props} className="text-[var(--color-primary-text)]" />;
    case "COLOUR_SHAPE_SORTING":
      return <Shapes {...props} className="text-[var(--color-terracotta-text)]" />;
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
}: FirstThenBoardProps) {
  const sorted = [...assignments].sort((a, b) => a.scheduleOrder - b.scheduleOrder);
  const completedCount = sorted.filter((item) => item.isCompleted).length;
  const remaining = sorted.filter((item) => !item.isCompleted);
  const firstItem = remaining[0];
  const thenItem = remaining[1];

  if (!firstItem) {
    return (
      <section
        aria-label="First-Then learning board"
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] p-8 text-center"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--color-surface)] border-2 border-[var(--color-sage)]">
          <CheckCircle2
            size={36}
            strokeWidth={2.25}
            aria-hidden="true"
            className="text-[var(--color-sage)]"
          />
        </div>
        <h2 className="mt-4 font-child text-[1.5rem] font-semibold leading-[1.35] text-[var(--color-sage-text)]">
          You finished today&apos;s board!
        </h2>
        <p className="mx-auto mt-2 max-w-[46ch] font-child text-base text-[var(--color-ink)]">
          Every activity on your board is complete. Visit your star shelf to see what you collected.
        </p>
        <div className="mt-6 flex justify-center">
          <Button size="child" variant="sage" onClick={onViewRewards}>
            <Star size={22} strokeWidth={2.25} aria-hidden="true" />
            See My Stars
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="First-Then learning board"
      className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] p-5 transition-colors sm:p-6"
    >
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-[minmax(0,1.25fr)_auto_minmax(0,1fr)] sm:gap-5">
        {/* FIRST slot — active assignment */}
        <article
          aria-label={`First activity: ${firstItem.activity.title}`}
          className="flex flex-col justify-between rounded-[var(--radius-card)] border-2 border-[var(--color-primary)] bg-[var(--color-surface)] p-6 shadow-[var(--shadow-card)]"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-3.5 py-1 font-child text-sm font-semibold tracking-wide text-[var(--color-primary-text)]">
                FIRST
              </span>
              <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] px-3 py-1 font-child text-sm font-semibold text-[var(--color-ink-muted)]">
                {formatDifficulty(firstItem.difficultyLevel)}
              </span>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-canvas)]">
                <ActivityGlyph activityType={firstItem.activity.activityType} />
              </div>
              <div>
                <h2 className="font-child text-[1.5rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
                  {firstItem.activity.title}
                </h2>
                {firstItem.activity.description ? (
                  <p className="mt-1 font-child text-base leading-[1.45] text-[var(--color-ink-muted)]">
                    {firstItem.activity.description}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-6">
            <Button
              size="child"
              variant="primary"
              className="w-full"
              onClick={() => onStartActivity(firstItem)}
            >
              <Play size={22} strokeWidth={2.25} aria-hidden="true" />
              Start Activity
            </Button>
          </div>
        </article>

        {/* Directional connector */}
        <div className="flex items-center justify-center" aria-hidden="true">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] text-[var(--color-primary-text)]">
            <ArrowRight size={24} strokeWidth={2.25} className="hidden sm:block" />
            <ArrowDown size={24} strokeWidth={2.25} className="sm:hidden" />
          </div>
        </div>

        {/* THEN slot — next assignment or final Star reward preview */}
        <article
          aria-label={
            thenItem
              ? `Then next activity: ${thenItem.activity.title}`
              : "Then reward: Earn Your Star!"
          }
          className="flex flex-col justify-between rounded-[var(--radius-card)] border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)] p-6"
        >
          <div>
            <span className="inline-flex items-center rounded-[var(--radius-pill)] bg-[var(--color-surface)] px-3.5 py-1 font-child text-sm font-semibold tracking-wide text-[var(--color-amber-text)] border border-[var(--color-amber)]">
              THEN
            </span>

            {thenItem ? (
              <div className="mt-5 flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--color-amber)] bg-[var(--color-surface)]">
                  <ActivityGlyph activityType={thenItem.activity.activityType} />
                </div>
                <div>
                  <h3 className="font-child text-[1.25rem] font-semibold leading-[1.3] text-[var(--color-ink)]">
                    {thenItem.activity.title}
                  </h3>
                  <p className="mt-1 font-child text-sm font-semibold text-[var(--color-amber-text)]">
                    Next up · {formatDifficulty(thenItem.difficultyLevel)}
                  </p>
                  {thenItem.activity.description ? (
                    <p className="mt-2 font-child text-sm leading-[1.45] text-[var(--color-ink-muted)]">
                      {thenItem.activity.description}
                    </p>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-button)] border-2 border-[var(--color-amber)] bg-[var(--color-surface)]">
                  <Star
                    size={30}
                    strokeWidth={2.25}
                    aria-hidden="true"
                    className="text-[var(--color-amber)]"
                  />
                </div>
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

          <p className="mt-6 inline-flex items-center gap-2 rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-surface)] px-3.5 py-2 font-child text-sm font-semibold text-[var(--color-amber-text)] tabular-nums">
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

      {/* Calm step tracker below board */}
      {sorted.length > 0 ? (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-decorative)] pt-4">
          <ol aria-label="Board progress" className="flex flex-wrap items-center gap-3">
            {sorted.map((item, idx) => (
              <li
                key={item.assignmentId}
                className={[
                  "inline-flex items-center gap-2 rounded-[var(--radius-pill)] border px-3 py-1.5 font-child text-sm font-semibold",
                  item.isCompleted
                    ? "border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                    : item.assignmentId === firstItem.assignmentId
                      ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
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
          <span className="font-child text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
            {completedCount} of {sorted.length} done
          </span>
        </div>
      ) : null}
    </section>
  );
}
