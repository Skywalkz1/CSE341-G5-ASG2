import type {
  LearningActivityDTO,
  ReportExportFormat,
  TeacherAnalyticsResponse,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Leaf,
  Star,
  Table,
  Target,
  Zap,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { apiClient } from "../../lib/apiClient";
import { gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import {
  type DateRangePreset,
  EmptyState,
  ErrorBanner,
  formatDateTime,
  formatDurationMs,
  resolveDateRange,
  TableSkeleton,
  triggerBlobDownload,
} from "../WorkspaceStates";

export function TeacherDashboardPage() {
  const [students, setStudents] = useState<TeacherStudentSummaryDTO[]>([]);
  const [activities, setActivities] = useState<LearningActivityDTO[]>([]);
  const [analytics, setAnalytics] = useState<TeacherAnalyticsResponse | null>(null);

  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [selectedActivityId, setSelectedActivityId] = useState("");
  const [datePreset, setDatePreset] = useState<DateRangePreset>("ALL");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exportingFormat, setExportingFormat] = useState<ReportExportFormat | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();
  const hasAnalytics = Boolean(!loading && analytics);

  useGSAP(
    () => {
      if (!motionAllowed || !hasAnalytics) return;

      gsap.from("[data-gsap='kpi-card']", {
        y: 10,
        autoAlpha: 0,
        stagger: 0.06,
        duration: 0.35,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    { scope: containerRef, dependencies: [motionAllowed, hasAnalytics], revertOnUpdate: true },
  );

  const activeRange = resolveDateRange(datePreset, customFrom, customTo);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [studentsRes, activitiesRes, analyticsRes] = await Promise.all([
        apiClient.getTeacherStudents(),
        apiClient.getActivities(),
        apiClient.getTeacherAnalytics({
          studentProfileId: selectedStudentId || undefined,
          activityId: selectedActivityId || undefined,
          from: activeRange.from,
          to: activeRange.to,
        }),
      ]);
      setStudents(studentsRes.students);
      setActivities(activitiesRes.activities);
      setAnalytics(analyticsRes);
    } catch {
      setError("Could not load class analytics right now. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }, [activeRange.from, activeRange.to, selectedActivityId, selectedStudentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleExport = async (format: ReportExportFormat) => {
    setExportingFormat(format);
    try {
      const { blob, filename } = await apiClient.exportReport({
        format,
        studentProfileId: selectedStudentId || undefined,
        activityId: selectedActivityId || undefined,
        from: activeRange.from,
        to: activeRange.to,
      });
      triggerBlobDownload(blob, filename);
    } catch {
      setError(`Failed to export ${format} report. Please retry.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const studentNameById = new Map(students.map((s) => [s.studentProfileId, s.fullName]));

  const activityBreakdown = (() => {
    if (!analytics) return [];
    const buckets = new Map<
      string,
      { id: string; title: string; count: number; accSum: number; durSum: number }
    >();
    for (const r of analytics.recentProgress) {
      const cur = buckets.get(r.activityId) ?? {
        id: r.activityId,
        title: r.activityTitle,
        count: 0,
        accSum: 0,
        durSum: 0,
      };
      cur.count += 1;
      cur.accSum += r.accuracyPct;
      cur.durSum += r.durationMs;
      buckets.set(r.activityId, cur);
    }
    return Array.from(buckets.values())
      .map((b) => ({
        id: b.id,
        title: b.title,
        attempts: b.count,
        avgAccuracyPct: b.count > 0 ? b.accSum / b.count : 0,
        avgDurationMs: b.count > 0 ? Math.round(b.durSum / b.count) : 0,
      }))
      .sort((a, b) => b.attempts - a.attempts);
  })();

  return (
    <div ref={containerRef} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
            Class Overview
          </h1>
          <p className="mt-1 max-w-[52ch] text-sm text-[var(--color-ink-muted)]">
            Track learner accuracy, completion pace, sensory modes, and responsiveness.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="floor"
            loading={exportingFormat === "PDF"}
            loadingLabel="Exporting PDF..."
            onClick={() => void handleExport("PDF")}
          >
            <Download size={18} strokeWidth={2.25} aria-hidden="true" />
            Export PDF
          </Button>
          <Button
            variant="secondary"
            size="floor"
            loading={exportingFormat === "XLSX"}
            loadingLabel="Exporting Excel..."
            onClick={() => void handleExport("XLSX")}
          >
            <Table size={18} strokeWidth={2.25} aria-hidden="true" />
            Export Excel
          </Button>
          <Button
            variant="secondary"
            size="floor"
            loading={exportingFormat === "CSV"}
            loadingLabel="Exporting CSV..."
            onClick={() => void handleExport("CSV")}
          >
            <FileSpreadsheet size={18} strokeWidth={2.25} aria-hidden="true" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <section
        aria-label="Analytics filters"
        className="flex flex-wrap items-end gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
      >
        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="filter-student"
            className="block text-xs font-semibold text-[var(--color-ink-muted)]"
          >
            Student
          </label>
          <select
            id="filter-student"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
          >
            <option value="">All Students</option>
            {students.map((s) => (
              <option key={s.studentProfileId} value={s.studentProfileId}>
                {s.fullName} (@{s.username})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[200px] flex-1">
          <label
            htmlFor="filter-activity"
            className="block text-xs font-semibold text-[var(--color-ink-muted)]"
          >
            Learning Activity
          </label>
          <select
            id="filter-activity"
            value={selectedActivityId}
            onChange={(e) => setSelectedActivityId(e.target.value)}
            className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
          >
            <option value="">All Activities</option>
            {activities.map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[170px] flex-1">
          <label
            htmlFor="filter-date-range"
            className="block text-xs font-semibold text-[var(--color-ink-muted)]"
          >
            Date Range
          </label>
          <select
            id="filter-date-range"
            value={datePreset}
            onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
            className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
          >
            <option value="ALL">All Time</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
            <option value="CUSTOM">Custom Range</option>
          </select>
        </div>

        {datePreset === "CUSTOM" ? (
          <>
            <div className="min-w-[155px]">
              <label
                htmlFor="filter-date-from"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                From
              </label>
              <input
                id="filter-date-from"
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              />
            </div>
            <div className="min-w-[155px]">
              <label
                htmlFor="filter-date-to"
                className="block text-xs font-semibold text-[var(--color-ink-muted)]"
              >
                To
              </label>
              <input
                id="filter-date-to"
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
              />
            </div>
          </>
        ) : null}

        {selectedStudentId || selectedActivityId || datePreset !== "ALL" ? (
          <Button
            variant="secondary"
            size="floor"
            onClick={() => {
              setSelectedStudentId("");
              setSelectedActivityId("");
              setDatePreset("ALL");
              setCustomFrom("");
              setCustomTo("");
            }}
          >
            Clear Filters
          </Button>
        ) : null}
      </section>

      {error ? <ErrorBanner message={error} onRetry={() => void loadData()} /> : null}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : analytics ? (
        <>
          {/* 4-Column Color-Coded Editorial KPI Strip */}
          <section
            aria-label="Summary metrics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <article
              data-gsap="kpi-card"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--color-ink-muted)]">Avg Accuracy</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]">
                  <Target size={18} strokeWidth={2.25} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[var(--color-primary-text)] tabular-nums">
                {analytics.avgAccuracyPct.toFixed(1)}%
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Across filtered attempts</p>
            </article>

            <article
              data-gsap="kpi-card"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--color-ink-muted)]">
                  Avg Completion Time
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber-text)]">
                  <Clock size={18} strokeWidth={2.25} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[var(--color-ink)] tabular-nums">
                {formatDurationMs(analytics.avgDurationMs)}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Calm, self-paced duration
              </p>
            </article>

            <article
              data-gsap="kpi-card"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--color-ink-muted)]">Total Completed</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]">
                  <CheckCircle2 size={18} strokeWidth={2.25} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[var(--color-sage-text)] tabular-nums">
                {analytics.totalAttempts}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">Synced progress records</p>
            </article>

            <article
              data-gsap="kpi-card"
              className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[var(--color-ink-muted)]">App Response Speed</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-input)] border border-[var(--color-sky)] bg-[var(--color-sky-soft)] text-[var(--color-sky-text)]">
                  <Zap size={18} strokeWidth={2.25} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2 text-3xl font-extrabold text-[var(--color-sky-text)] tabular-nums">
                {analytics.avgFeedbackLatencyP95Ms !== null
                  ? `${analytics.avgFeedbackLatencyP95Ms} ms`
                  : "--"}
              </p>
              <p className="mt-1 text-xs text-[var(--color-ink-muted)]">
                Target &lt; 100 ms tap response
              </p>
            </article>
          </section>

          {/* Activity Performance Breakdown */}
          {activityBreakdown.length > 0 ? (
            <section aria-labelledby="activity-breakdown-heading" className="space-y-3">
              <h2
                id="activity-breakdown-heading"
                className="font-display text-lg font-bold text-[var(--color-ink)]"
              >
                Activity Performance Breakdown
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {activityBreakdown.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-[var(--color-ink)]">{item.title}</p>
                      <span className="text-sm font-bold text-[var(--color-primary-text)] tabular-nums">
                        {item.avgAccuracyPct.toFixed(1)}%
                      </span>
                    </div>
                    <div
                      className="mt-2.5 h-2.5 w-full overflow-hidden rounded-[var(--radius-pill)] bg-[var(--color-surface-muted)]"
                      role="progressbar"
                      aria-label={`${item.title} average accuracy`}
                      aria-valuenow={Math.round(item.avgAccuracyPct)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div
                        className="h-full rounded-[var(--radius-pill)] bg-[var(--color-primary)]"
                        style={{ width: `${Math.min(100, Math.max(2, item.avgAccuracyPct))}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-[var(--color-ink-muted)] tabular-nums">
                      {item.attempts} {item.attempts === 1 ? "attempt" : "attempts"} · Avg{" "}
                      {formatDurationMs(item.avgDurationMs)}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Student Roster Table */}
          <section aria-labelledby="students-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2
                id="students-heading"
                className="font-display text-lg font-bold text-[var(--color-ink)]"
              >
                Students ({students.length})
              </h2>
              <Link
                to="/teacher/assignments"
                className="inline-flex min-h-[48px] items-center gap-1.5 text-sm font-semibold text-[var(--color-primary-text)] hover:underline"
              >
                Manage First-Then Schedules
                <ArrowRight size={16} strokeWidth={2.25} aria-hidden="true" />
              </Link>
            </div>

            {students.length === 0 ? (
              <EmptyState
                title="No students enrolled yet"
                description="Ask an administrator to create a student account to begin assigning activities."
              />
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
                    <tr className="border-b-2 border-[var(--color-border-decorative)]">
                      <th scope="col" className="px-4 py-3.5">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Sensory Mode
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Latest Accuracy
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Completed
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Total Stars
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-right">
                        Profile &amp; Notes
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-decorative)]">
                    {students.map((student) => (
                      <tr key={student.studentProfileId} className="hover:bg-[var(--color-canvas)]">
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-[var(--color-ink)]">
                            {student.fullName}
                          </p>
                          <p className="text-xs text-[var(--color-ink-muted)]">
                            @{student.username}
                          </p>
                        </td>
                        <td className="px-4 py-3.5">
                          {student.calmMode ? (
                            <span className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary-text)]">
                              <Leaf size={14} strokeWidth={2.25} aria-hidden="true" />
                              Calm Mode On
                            </span>
                          ) : (
                            <span className="inline-flex whitespace-nowrap items-center rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] px-3 py-1 text-xs font-semibold text-[var(--color-ink-muted)]">
                              Standard Mode
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums">
                          {student.latestAccuracyPct !== null
                            ? `${student.latestAccuracyPct.toFixed(1)}%`
                            : "--"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                          {student.completedCount}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 font-semibold text-[var(--color-amber-text)] tabular-nums">
                            <Star
                              size={14}
                              strokeWidth={2.25}
                              aria-hidden="true"
                              className="text-[var(--color-amber)]"
                            />
                            {student.totalPoints}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-right">
                          <Link
                            to={`/teacher/students/${student.studentProfileId}`}
                            className="inline-flex min-h-[48px] whitespace-nowrap items-center gap-1.5 rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-ink)] no-underline hover:bg-[var(--color-surface-muted)]"
                          >
                            View Profile
                            <ArrowRight size={14} strokeWidth={2.25} aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Recent Progress Records */}
          <section aria-labelledby="recent-progress-heading" className="space-y-3">
            <h2
              id="recent-progress-heading"
              className="font-display text-lg font-bold text-[var(--color-ink)]"
            >
              Recent Activity Progress
            </h2>

            {analytics.recentProgress.length === 0 ? (
              <EmptyState
                title="No progress records match these filters"
                description="Try clearing your student or activity filters, or assign a new activity."
                action={
                  <Link
                    to="/teacher/assignments"
                    className="inline-flex min-h-[48px] items-center rounded-[var(--radius-button)] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--color-on-accent)] no-underline hover:bg-[var(--color-primary-hover)]"
                  >
                    Assign Activity
                  </Link>
                }
              />
            ) : (
              <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
                    <tr className="border-b-2 border-[var(--color-border-decorative)]">
                      <th scope="col" className="px-4 py-3.5">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Activity
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Difficulty
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Accuracy
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Duration
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Response Speed
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Completed At
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border-decorative)]">
                    {analytics.recentProgress.map((record) => (
                      <tr key={record.id} className="hover:bg-[var(--color-canvas)]">
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-ink)]">
                          {studentNameById.get(record.studentProfileId) ?? "Student"}
                        </td>
                        <td className="px-4 py-3.5">{record.activityTitle}</td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-[var(--color-ink-muted)]">
                          {record.difficultyLevel}
                        </td>
                        <td className="px-4 py-3.5 font-semibold text-[var(--color-sage-text)] tabular-nums">
                          {record.accuracyPct.toFixed(1)}%
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 tabular-nums">
                          {formatDurationMs(record.durationMs)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs tabular-nums">
                          {record.feedbackLatencyP95Ms !== null
                            ? `${record.feedbackLatencyP95Ms} ms`
                            : "--"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                          {formatDateTime(record.attemptedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
