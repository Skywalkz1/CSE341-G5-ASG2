import type {
  TeacherAnalyticsResponse,
  TeacherNoteDTO,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";
import { ArrowLeft, CalendarClock, Leaf, MessageSquarePlus, Star } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { apiClient } from "../../lib/apiClient";
import { Button } from "../../ui_components/Button";
import {
  EmptyState,
  ErrorBanner,
  formatDateTime,
  formatDurationMs,
  TableSkeleton,
} from "../WorkspaceStates";

export function StudentDetailPage() {
  const { studentProfileId } = useParams();

  const [student, setStudent] = useState<TeacherStudentSummaryDTO | null>(null);
  const [analytics, setAnalytics] = useState<TeacherAnalyticsResponse | null>(null);
  const [notes, setNotes] = useState<TeacherNoteDTO[]>([]);
  const [noteInput, setNoteInput] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStudent = useCallback(async () => {
    if (!studentProfileId) return;
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, analyticsRes, notesRes] = await Promise.all([
        apiClient.getTeacherStudents(),
        apiClient.getTeacherAnalytics({ studentProfileId }),
        apiClient.getStudentNotes(studentProfileId),
      ]);
      const found =
        studentsRes.students.find((s) => s.studentProfileId === studentProfileId) ?? null;
      setStudent(found);
      setAnalytics(analyticsRes);
      setNotes(notesRes.notes);
    } catch {
      setError("Could not load this student's profile right now.");
    } finally {
      setLoading(false);
    }
  }, [studentProfileId]);

  useEffect(() => {
    void loadStudent();
  }, [loadStudent]);

  const handleSaveNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!studentProfileId) return;
    const trimmed = noteInput.trim();
    if (!trimmed) {
      setNoteError("Please write an observation before saving.");
      return;
    }
    if (trimmed.length > 2000) {
      setNoteError("Observation notes must be 2000 characters or fewer.");
      return;
    }

    setSavingNote(true);
    setNoteError(null);
    try {
      const res = await apiClient.createStudentNote(studentProfileId, { content: trimmed });
      setNotes((prev) => [res.note, ...prev]);
      setNoteInput("");
    } catch {
      setNoteError("Could not save observation note. Please try again.");
    } finally {
      setSavingNote(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-5">
        <TableSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={() => void loadStudent()} />;
  }

  if (!student) {
    return (
      <EmptyState
        title="Student profile not found"
        description="Return to the class overview to pick an enrolled learner."
        action={
          <Link
            to="/teacher"
            className="inline-flex min-h-[48px] items-center rounded-[var(--radius-button)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-on-accent)] no-underline"
          >
            Back to Class Overview
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/teacher"
            className="inline-flex min-h-[48px] items-center gap-1.5 text-sm font-semibold text-[var(--color-primary-text)] hover:underline"
          >
            <ArrowLeft size={16} strokeWidth={2.25} aria-hidden="true" />
            Back to Class Overview
          </Link>
          <h1 className="mt-1 font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
            {student.fullName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <span className="text-sm text-[var(--color-ink-muted)]">@{student.username}</span>
            <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-amber-text)] tabular-nums">
              <Star
                size={14}
                strokeWidth={2.25}
                aria-hidden="true"
                className="text-[var(--color-amber)]"
              />
              {student.totalPoints} Stars
            </span>
            {student.calmMode ? (
              <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary-text)]">
                <Leaf size={14} strokeWidth={2.25} aria-hidden="true" />
                Calm Mode Active
              </span>
            ) : (
              <span className="inline-flex items-center rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-surface)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-muted)]">
                Standard Mode
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/teacher/assignments?student=${student.studentProfileId}`}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-button)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-4 py-2.5 text-sm font-semibold text-[var(--color-ink)] no-underline hover:bg-[var(--color-surface-muted)]"
        >
          <CalendarClock size={18} strokeWidth={2.25} aria-hidden="true" />
          Edit First-Then Schedule
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* Progress Breakdown */}
        <section aria-labelledby="student-progress-heading" className="space-y-3">
          <h2
            id="student-progress-heading"
            className="font-display text-lg font-bold text-[var(--color-ink)]"
          >
            Progress History ({analytics?.totalAttempts ?? 0})
          </h2>

          {!analytics || analytics.recentProgress.length === 0 ? (
            <EmptyState
              title="No completed activities yet"
              description="Once this learner finishes an activity, accuracy and response latency appear here."
            />
          ) : (
            <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
                  <tr className="border-b-2 border-[var(--color-border-decorative)]">
                    <th scope="col" className="px-4 py-3">
                      Activity
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Level
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Accuracy
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Time
                    </th>
                    <th scope="col" className="px-4 py-3">
                      p95
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border-decorative)]">
                  {analytics.recentProgress.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--color-canvas)]">
                      <td className="px-4 py-3 font-semibold text-[var(--color-ink)]">
                        {item.activityTitle}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-[var(--color-ink-muted)]">
                        {item.difficultyLevel}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--color-sage-text)] tabular-nums">
                        {item.accuracyPct.toFixed(1)}%
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {formatDurationMs(item.durationMs)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        {item.feedbackLatencyP95Ms !== null
                          ? `${item.feedbackLatencyP95Ms}ms`
                          : "--"}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-ink-muted)] tabular-nums">
                        {formatDateTime(item.attemptedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Timestamped Observation Notes */}
        <section aria-labelledby="student-notes-heading" className="space-y-4">
          <h2
            id="student-notes-heading"
            className="font-display text-lg font-bold text-[var(--color-ink)]"
          >
            Timestamped Teacher Notes
          </h2>

          <form
            onSubmit={handleSaveNote}
            className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5"
          >
            <label
              htmlFor="teacher-note-input"
              className="block text-sm font-semibold text-[var(--color-ink)]"
            >
              New observation note
            </label>
            <textarea
              id="teacher-note-input"
              rows={3}
              maxLength={2000}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Record sensory comfort, focus cues, or learning milestones..."
              className="mt-2 w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-ink)]"
            />
            {noteError ? (
              <p
                role="alert"
                className="mt-2 text-xs font-semibold text-[var(--color-danger-text)]"
              >
                {noteError}
              </p>
            ) : null}
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
                {noteInput.length} / 2000 chars
              </span>
              <Button
                type="submit"
                variant="primary"
                size="floor"
                loading={savingNote}
                loadingLabel="Saving note..."
              >
                <MessageSquarePlus size={18} strokeWidth={2.25} aria-hidden="true" />
                Save Note
              </Button>
            </div>
          </form>

          {notes.length === 0 ? (
            <EmptyState
              title="No observation notes yet"
              description="Add the first developmental note above to track sensory and learning progress."
            />
          ) : (
            <ol className="space-y-3">
              {notes.map((note) => (
                <li
                  key={note.id}
                  className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
                >
                  <p className="text-sm leading-relaxed text-[var(--color-ink)]">{note.content}</p>
                  <p className="mt-2.5 flex items-center justify-between gap-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                    <span className="font-semibold text-[var(--color-primary-text)]">
                      {note.teacherName}
                    </span>
                    <time dateTime={note.createdAt}>{formatDateTime(note.createdAt)}</time>
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  );
}
