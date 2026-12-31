import type {
  DifficultyLevel,
  LearningActivityDTO,
  ScheduleAssignmentDTO,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";
import { DIFFICULTY_LEVELS } from "@bijak-ppdk/shared";
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { apiClient } from "../../lib/apiClient";
import { Flip, gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import { EmptyState, ErrorBanner, TableSkeleton } from "../WorkspaceStates";

export function AssignmentsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStudentRef = useRef(searchParams.get("student") ?? "");

  const [students, setStudents] = useState<TeacherStudentSummaryDTO[]>([]);
  const [activities, setActivities] = useState<LearningActivityDTO[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState(initialStudentRef.current);
  const [assignments, setAssignments] = useState<ScheduleAssignmentDTO[]>([]);

  const [newActivityId, setNewActivityId] = useState("");
  const [newDifficulty, setNewDifficulty] = useState<DifficultyLevel>("EASY");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const motionAllowed = useMotionAllowed();
  const orderSignature = assignments.map((a) => a.assignmentId).join(",");

  useGSAP(
    () => {
      if (!motionAllowed || loading || assignments.length === 0) return;

      gsap.from("[data-gsap='schedule-item']", {
        y: 10,
        autoAlpha: 0.01,
        stagger: 0.05,
        duration: 0.32,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    {
      scope: containerRef,
      dependencies: [motionAllowed, loading, selectedStudentId],
      revertOnUpdate: true,
    },
  );

  useGSAP(
    () => {
      const state = flipStateRef.current;
      flipStateRef.current = null;
      if (!state || !motionAllowed) return;

      Flip.from(state, {
        duration: 0.35,
        ease: "power2.out",
        simple: true,
        clearProps: "transform",
      });
    },
    {
      scope: containerRef,
      dependencies: [orderSignature, motionAllowed],
      revertOnUpdate: true,
    },
  );

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, activitiesRes] = await Promise.all([
        apiClient.getTeacherStudents(),
        apiClient.getActivities(),
      ]);
      setStudents(studentsRes.students);
      setActivities(activitiesRes.activities);
      const initialStudent =
        initialStudentRef.current || studentsRes.students[0]?.studentProfileId || "";
      if (initialStudent) {
        setSelectedStudentId(initialStudent);
        const sched = await apiClient.getStudentScheduleForTeacher(initialStudent);
        setAssignments(sched.assignments);
      }
      setNewActivityId((prev) => prev || activitiesRes.activities[0]?.id || "");
    } catch {
      setError("Could not load assignments right now. Please retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap();
  }, [loadBootstrap]);

  const handleSelectStudent = async (nextId: string) => {
    setSelectedStudentId(nextId);
    setSearchParams(nextId ? { student: nextId } : {});
    setStatusMsg(null);
    setError(null);
    try {
      const sched = await apiClient.getStudentScheduleForTeacher(nextId);
      setAssignments(sched.assignments);
    } catch {
      setError("Could not load selected student's First-Then schedule.");
    }
  };

  const handleAddAssignment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedStudentId || !newActivityId) return;
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiClient.createAssignment({
        studentProfileId: selectedStudentId,
        activityId: newActivityId,
        difficultyLevel: newDifficulty,
        scheduleOrder: assignments.length + 1,
      });
      setAssignments((prev) =>
        [...prev, res.assignment].sort((a, b) => a.scheduleOrder - b.scheduleOrder),
      );
      setStatusMsg(`Assigned "${res.assignment.activity.title}" to the learning board.`);
    } catch {
      setError("Could not add activity assignment.");
    } finally {
      setSaving(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (!selectedStudentId || targetIdx < 0 || targetIdx >= assignments.length) return;
    const nextOrder = [...assignments];
    const [moved] = nextOrder.splice(index, 1);
    if (!moved) return;
    nextOrder.splice(targetIdx, 0, moved);

    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiClient.reorderSchedule(selectedStudentId, {
        orderedAssignmentIds: nextOrder.map((a) => a.assignmentId),
      });
      if (motionAllowed && listRef.current) {
        flipStateRef.current = Flip.getState(listRef.current.querySelectorAll("[data-flip-id]"));
      }
      setAssignments(res.assignments);
      setStatusMsg("Updated First-Then board order.");
    } catch {
      setError("Could not reorder schedule.");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (assignmentId: string, title: string) => {
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      await apiClient.deleteAssignment(assignmentId);
      setAssignments((prev) =>
        prev
          .filter((a) => a.assignmentId !== assignmentId)
          .map((a, idx) => ({ ...a, scheduleOrder: idx + 1 })),
      );
      setStatusMsg(`Removed "${title}" from the board.`);
    } catch {
      setError("Could not remove assignment.");
    } finally {
      setSaving(false);
    }
  };

  const activeStudent = students.find((s) => s.studentProfileId === selectedStudentId);
  const queuedCount = assignments.filter((a) => !a.isCompleted).length;
  const completedCount = assignments.length - queuedCount;
  const isDuplicateQueued = assignments.some(
    (a) =>
      !a.isCompleted &&
      a.activity.id === newActivityId &&
      a.difficultyLevel === newDifficulty,
  );
  const selectedActivityTitle = activities.find((a) => a.id === newActivityId)?.title;

  return (
    <div ref={containerRef} className="space-y-6">
      <div>
        <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
          Activity Assignments
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Assign learning exercises, choose difficulty, and order each learner&apos;s First-Then
          schedule.
        </p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void loadBootstrap()} /> : null}

      {statusMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-input)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-sage-text)]"
        >
          <CheckCircle2 size={18} strokeWidth={2.25} aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <>
          {/* Student Selector + Assign New Form */}
          <form
            onSubmit={handleAddAssignment}
            className="grid grid-cols-1 gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 md:grid-cols-4 md:items-end"
          >
            <div>
              <label
                htmlFor="assign-student"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                Student
              </label>
              <select
                id="assign-student"
                value={selectedStudentId}
                onChange={(e) => void handleSelectStudent(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              >
                {students.map((s) => (
                  <option key={s.studentProfileId} value={s.studentProfileId}>
                    {s.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="assign-activity"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                Activity
              </label>
              <select
                id="assign-activity"
                value={newActivityId}
                onChange={(e) => setNewActivityId(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              >
                {activities.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="assign-difficulty"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                Difficulty
              </label>
              <select
                id="assign-difficulty"
                value={newDifficulty}
                onChange={(e) => setNewDifficulty(e.target.value as DifficultyLevel)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              >
                {DIFFICULTY_LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="floor"
              disabled={isDuplicateQueued}
              loading={saving}
              loadingLabel="Saving..."
            >
              <Plus size={18} strokeWidth={2.25} aria-hidden="true" />
              Add to Board
            </Button>

            {isDuplicateQueued ? (
              <p
                role="alert"
                className="md:col-span-4 rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--color-amber-text)]"
              >
                {selectedActivityTitle ?? "This activity"} ({newDifficulty}) is already queued on{" "}
                {activeStudent ? `${activeStudent.fullName}'s` : "this"} board. Choose a different
                activity or difficulty level.
              </p>
            ) : null}
          </form>

          {/* Ordered First-Then Schedule */}
          <section aria-labelledby="schedule-order-heading" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="schedule-order-heading"
                className="font-display text-lg font-bold text-[var(--color-ink)]"
              >
                {activeStudent
                  ? `${activeStudent.fullName}'s First-Then Schedule`
                  : "First-Then Schedule"}
              </h2>
              {assignments.length > 0 ? (
                <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)] tabular-nums">
                  {queuedCount} queued · {completedCount} completed
                </span>
              ) : null}
            </div>

            {assignments.length === 0 ? (
              <EmptyState
                title="No activities on this learner's board yet"
                description="Choose an activity and difficulty above to build their First-Then learning sequence."
              />
            ) : (
              <ol ref={listRef} className="space-y-3">
                {assignments.map((item, idx) => (
                  <li
                    key={item.assignmentId}
                    data-flip-id={item.assignmentId}
                    data-gsap="schedule-item"
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className={[
                          "inline-flex min-w-[78px] items-center justify-center rounded-[var(--radius-pill)] px-3 py-1 text-xs font-bold tabular-nums",
                          idx === 0
                            ? "bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
                            : idx === 1
                              ? "bg-[var(--color-amber-soft)] text-[var(--color-amber-text)]"
                              : "bg-[var(--color-surface-muted)] text-[var(--color-ink-muted)]",
                        ].join(" ")}
                      >
                        {idx === 0 ? "1 · FIRST" : idx === 1 ? "2 · THEN" : `#${idx + 1}`}
                      </span>

                      <div>
                        <p className="font-semibold text-[var(--color-ink)]">
                          {item.activity.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                          <span className="font-semibold">{item.difficultyLevel}</span>
                          <span>·</span>
                          <span>{item.isCompleted ? "Completed" : "Queued"}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        size="floor"
                        variant="secondary"
                        disabled={saving || idx === 0}
                        aria-label={`Move Up ${item.activity.title}`}
                        onClick={() => void handleMove(idx, -1)}
                      >
                        <ArrowUp size={16} strokeWidth={2.25} aria-hidden="true" />
                        Move Up
                      </Button>
                      <Button
                        size="floor"
                        variant="secondary"
                        disabled={saving || idx === assignments.length - 1}
                        aria-label={`Move Down ${item.activity.title}`}
                        onClick={() => void handleMove(idx, 1)}
                      >
                        <ArrowDown size={16} strokeWidth={2.25} aria-hidden="true" />
                        Move Down
                      </Button>
                      <button
                        type="button"
                        disabled={saving}
                        aria-label={`Remove ${item.activity.title}`}
                        onClick={() => void handleRemove(item.assignmentId, item.activity.title)}
                        className="child-interactive inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-[var(--radius-button)] border-2 border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-4 py-2.5 text-sm font-semibold text-[var(--color-danger-text)] transition-colors hover:bg-[var(--color-danger)] hover:text-[var(--color-on-accent)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <Trash2 size={16} strokeWidth={2.25} aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </div>
  );
}
