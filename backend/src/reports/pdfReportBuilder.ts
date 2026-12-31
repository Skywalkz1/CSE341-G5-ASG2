import type {
  ProgressRecordSummaryDTO,
  RewardAwardDTO,
  TeacherNoteDTO,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";
import PDFDocument from "pdfkit";
import { getTeacherAnalytics } from "../services/analyticsService.js";
import { listActivities } from "../services/assignmentService.js";
import { listRewardAwardsForStudent } from "../services/rewardService.js";
import { listNotesForStudent, listTeacherStudents } from "../services/studentService.js";
import { formatDateRangeLabel, type ReportFilter } from "./csvReportBuilder.js";

export interface ReportActorInfo {
  fullName: string;
  username: string;
}

interface ActivityAggregate {
  activityTitle: string;
  attempts: number;
  avgAccuracyPct: number;
  avgDurationMs: number;
  avgScore: number;
}

interface ScopedNote extends TeacherNoteDTO {
  studentName: string;
}

interface ScopedAward extends RewardAwardDTO {
  studentName: string;
}

const COLORS = {
  teal: "#000000",
  tealText: "#000000",
  ink: "#000000",
  muted: "#000000",
  headerWash: "#FFFFFF",
  barTrack: "#E5E5E5",
  hairline: "#D4D4D4",
  white: "#FFFFFF",
} as const;

const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 44;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;
const SAFE_BOTTOM_Y = PAGE_HEIGHT - 64;

function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

function formatDisplayDateTime(iso: string): string {
  try {
    return `${new Intl.DateTimeFormat("en-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kuala_Lumpur",
    }).format(new Date(iso))} MYT`;
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-MY", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Asia/Kuala_Lumpur",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

function buildReportRef(generatedAt: Date): string {
  const y = generatedAt.getUTCFullYear();
  const m = String(generatedAt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(generatedAt.getUTCDate()).padStart(2, "0");
  const suffix = generatedAt.getTime().toString(36).slice(-4).toUpperCase();
  return `PPDK-${y}${m}${d}-${suffix}`;
}

function accuracyTierLabel(pct: number): string {
  if (pct >= 80) return "Strong mastery";
  if (pct >= 60) return "Steady progress";
  return "Developing support";
}

function truncateText(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, Math.max(0, maxChars - 3))}...`;
}

function computeActivityBreakdown(records: ProgressRecordSummaryDTO[]): ActivityAggregate[] {
  const buckets = new Map<
    string,
    { title: string; count: number; accSum: number; durSum: number; scoreSum: number }
  >();
  for (const r of records) {
    const cur = buckets.get(r.activityId) ?? {
      title: r.activityTitle,
      count: 0,
      accSum: 0,
      durSum: 0,
      scoreSum: 0,
    };
    cur.count += 1;
    cur.accSum += r.accuracyPct;
    cur.durSum += r.durationMs;
    cur.scoreSum += r.score;
    buckets.set(r.activityId, cur);
  }
  return Array.from(buckets.values())
    .map((b) => ({
      activityTitle: b.title,
      attempts: b.count,
      avgAccuracyPct: b.count > 0 ? b.accSum / b.count : 0,
      avgDurationMs: b.count > 0 ? b.durSum / b.count : 0,
      avgScore: b.count > 0 ? b.scoreSum / b.count : 0,
    }))
    .sort((a, b) => b.attempts - a.attempts);
}

export async function buildPdfReport(
  filter: ReportFilter = {},
  actor?: ReportActorInfo,
): Promise<Buffer> {
  const [analytics, students, activities] = await Promise.all([
    getTeacherAnalytics(filter, 200),
    listTeacherStudents(),
    listActivities(),
  ]);

  const studentMap = new Map<string, TeacherStudentSummaryDTO>(
    students.map((s) => [s.studentProfileId, s]),
  );
  const selectedStudent = filter.studentProfileId
    ? studentMap.get(filter.studentProfileId)
    : undefined;
  const selectedActivity = filter.activityId
    ? activities.find((a) => a.id === filter.activityId)
    : undefined;

  const targetStudents = selectedStudent ? [selectedStudent] : students;
  const [notesArrays, awardsArrays] = await Promise.all([
    Promise.all(
      targetStudents.map(async (student) => {
        const notes = await listNotesForStudent(student.studentProfileId).catch(() => []);
        return notes.map((n) => ({ ...n, studentName: student.fullName }));
      }),
    ),
    Promise.all(
      targetStudents.map(async (student) => {
        const awards = await listRewardAwardsForStudent(student.studentProfileId).catch(() => []);
        return awards.map((a) => ({ ...a, studentName: student.fullName }));
      }),
    ),
  ]);

  const inRange = (iso: string) => {
    const t = new Date(iso).getTime();
    if (filter.from && t < filter.from.getTime()) return false;
    if (filter.to && t > filter.to.getTime()) return false;
    return true;
  };

  const scopedNotes: ScopedNote[] = notesArrays
    .flat()
    .filter((n) => inRange(n.createdAt))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 10);

  const scopedAwards: ScopedAward[] = awardsArrays
    .flat()
    .filter((a) => inRange(a.awardedAt))
    .sort((a, b) => b.awardedAt.localeCompare(a.awardedAt))
    .slice(0, 12);

  const breakdown = computeActivityBreakdown(analytics.recentProgress);
  const generatedAt = new Date();
  const reportRef = buildReportRef(generatedAt);

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      bufferPages: true,
      info: {
        Title: "Bijak PPDK · USM — Student Progress Report",
        Author: actor ? `${actor.fullName} (@${actor.username})` : "Bijak PPDK · USM",
        Subject: "PPDK USM Learner Progress Report",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    let y = MARGIN;

    const ensureSpace = (needed: number, onNewPage?: () => void) => {
      if (y + needed > SAFE_BOTTOM_Y) {
        doc.addPage();
        y = MARGIN;
        if (onNewPage) onNewPage();
      }
    };

    const drawRule = (yPos: number, color: string = COLORS.hairline, width = 0.5) => {
      doc
        .moveTo(MARGIN, yPos)
        .lineTo(MARGIN + CONTENT_WIDTH, yPos)
        .lineWidth(width)
        .strokeColor(color)
        .stroke();
    };

    const drawGridRow = (
      yTop: number,
      rowH: number,
      cols: { w: number }[],
      includeTop = false,
    ) => {
      if (includeTop) drawRule(yTop, COLORS.ink, 0.5);
      drawRule(yTop + rowH, COLORS.ink, 0.5);
      let x = MARGIN;
      doc
        .moveTo(x, yTop)
        .lineTo(x, yTop + rowH)
        .lineWidth(0.5)
        .strokeColor(COLORS.ink)
        .stroke();
      for (const c of cols) {
        x += c.w;
        doc
          .moveTo(x, yTop)
          .lineTo(x, yTop + rowH)
          .lineWidth(0.5)
          .strokeColor(COLORS.ink)
          .stroke();
      }
    };

    const drawSectionHeading = (title: string, minBodySpace = 52) => {
      ensureSpace(18 + minBodySpace);
      doc
        .font("Helvetica-Bold")
        .fontSize(10.5)
        .fillColor(COLORS.teal)
        .text(title, MARGIN, y, { lineBreak: false });
      y += 18;
    };

    // 1. Clean Institutional Letterhead (consistent with website "Bijak PPDK · USM")
    doc
      .font("Helvetica-Bold")
      .fontSize(15)
      .fillColor(COLORS.teal)
      .text("Bijak PPDK · USM", MARGIN, y, { lineBreak: false });
    doc
      .font("Helvetica-Bold")
      .fontSize(10.5)
      .fillColor(COLORS.ink)
      .text("Student Progress Report", MARGIN, y + 20, { lineBreak: false });
    doc
      .font("Helvetica")
      .fontSize(8.2)
      .fillColor(COLORS.muted)
      .text("Pertubuhan Pemulihan Dalam Komuniti (PPDK) USM", MARGIN, y + 34, {
        lineBreak: false,
      });

    const scopeLabel = selectedStudent ? "Individual Student" : "Class Overview";
    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(COLORS.muted)
      .text(`Ref: ${reportRef}`, MARGIN, y + 2, {
        width: CONTENT_WIDTH,
        align: "right",
        lineBreak: false,
      })
      .text(`Generated: ${formatDisplayDateTime(generatedAt.toISOString())}`, MARGIN, y + 14, {
        width: CONTENT_WIDTH,
        align: "right",
        lineBreak: false,
      })
      .font("Helvetica-Bold")
      .fillColor(COLORS.ink)
      .text(`Scope: ${scopeLabel}`, MARGIN, y + 26, {
        width: CONTENT_WIDTH,
        align: "right",
        lineBreak: false,
      });

    y += 50;
    drawRule(y, COLORS.teal, 1.2);
    y += 11;

    // 2. Inline Scope Metadata Grid (2 rows x 3 columns, no truncation)
    const preparedBy = actor ? `${actor.fullName} (@${actor.username})` : "PPDK Educator";
    const studentScopeLabel = selectedStudent
      ? `${selectedStudent.fullName} (@${selectedStudent.username})`
      : `All Students (${students.length} enrolled)`;
    const activityScopeLabel = selectedActivity
      ? selectedActivity.title
      : filter.activityId
        ? filter.activityId
        : "All Learning Activities";

    const metaRows = [
      [
        { k: "Prepared By", v: preparedBy },
        { k: "Student Scope", v: studentScopeLabel },
        { k: "Activity Scope", v: activityScopeLabel },
      ],
      [
        { k: "Date Range", v: formatDateRangeLabel(filter.fromLabel, filter.toLabel) },
        { k: "Records", v: `${analytics.totalAttempts} progress records` },
      ],
    ];
    const metaColW = CONTENT_WIDTH / 3;
    for (const row of metaRows) {
      let maxRowH = 22;
      row.forEach((item, idx) => {
        const mx = MARGIN + idx * metaColW;
        const colInnerW = metaColW - 10;
        doc
          .font("Helvetica")
          .fontSize(7.2)
          .fillColor(COLORS.muted)
          .text(item.k, mx, y, { width: colInnerW, lineBreak: false });
        doc.font("Helvetica-Bold").fontSize(8.4);
        const valH = doc.heightOfString(item.v, { width: colInnerW });
        doc.fillColor(COLORS.ink).text(item.v, mx, y + 10.5, { width: colInnerW });
        maxRowH = Math.max(maxRowH, 10.5 + valH + 6);
      });
      y += maxRowH;
    }
    y += 4;
    drawRule(y, COLORS.hairline, 0.5);
    y += 14;

    // 3. Quiet Horizontal KPI Summary Strip (single linen wash + vertical hairlines)
    const completedAttempts = analytics.recentProgress.filter(
      (r) => r.completionStatus === "COMPLETED",
    ).length;
    const completionPct =
      analytics.recentProgress.length > 0
        ? Math.round((completedAttempts / analytics.recentProgress.length) * 100)
        : 0;
    const p95Text =
      analytics.avgFeedbackLatencyP95Ms !== null
        ? `${analytics.avgFeedbackLatencyP95Ms.toFixed(1)} ms`
        : "N/A";
    const p95Sub =
      analytics.avgFeedbackLatencyP95Ms !== null
        ? analytics.avgFeedbackLatencyP95Ms < 100
          ? "Within <100 ms target"
          : "Above 100 ms target"
        : "No telemetry yet";

    // 3. Clean Text-Only KPI Summary Row (white background, black text, no card)
    const stripH = 44;

    const kpis = [
      {
        label: "TOTAL ATTEMPTS",
        value: String(analytics.totalAttempts),
        sub: `${completionPct}% completed`,
        color: COLORS.ink,
      },
      {
        label: "AVERAGE ACCURACY",
        value: `${analytics.avgAccuracyPct.toFixed(1)}%`,
        sub: accuracyTierLabel(analytics.avgAccuracyPct),
        color: COLORS.tealText,
      },
      {
        label: "AVG COMPLETION TIME",
        value: formatDuration(analytics.avgDurationMs),
        sub: "Self-paced duration",
        color: COLORS.ink,
      },
      {
        label: "APP RESPONSE SPEED",
        value: p95Text,
        sub: p95Sub,
        color: COLORS.ink,
      },
    ];
    const kpiW = CONTENT_WIDTH / kpis.length;
    kpis.forEach((kpi, idx) => {
      const kx = MARGIN + idx * kpiW;
      doc
        .font("Helvetica-Bold")
        .fontSize(6.8)
        .fillColor(COLORS.muted)
        .text(kpi.label, kx, y + 2, { width: kpiW - 12, lineBreak: false });
      doc
        .font("Helvetica-Bold")
        .fontSize(14.5)
        .fillColor(kpi.color)
        .text(kpi.value, kx, y + 13, { width: kpiW - 12, lineBreak: false });
      doc
        .font("Helvetica")
        .fontSize(7.4)
        .fillColor(COLORS.muted)
        .text(kpi.sub, kx, y + 31, { width: kpiW - 12, lineBreak: false });
    });

    y += stripH + 22;

    // 4. Student Profile Summary OR Class Overview
    if (selectedStudent) {
      drawSectionHeading("Student Profile", 42);
      const profileCols = [
        { k: "Student", v: selectedStudent.fullName, w: CONTENT_WIDTH * 0.22 },
        { k: "Username", v: `@${selectedStudent.username}`, w: CONTENT_WIDTH * 0.18 },
        {
          k: "Sensory Mode",
          v: selectedStudent.calmMode ? "Calm Mode" : "Standard Mode",
          w: CONTENT_WIDTH * 0.18,
        },
        { k: "Completed", v: `${selectedStudent.completedCount} activities`, w: CONTENT_WIDTH * 0.15 },
        {
          k: "Latest Accuracy",
          v:
            selectedStudent.latestAccuracyPct !== null
              ? `${selectedStudent.latestAccuracyPct.toFixed(1)}%`
              : "--",
          w: CONTENT_WIDTH * 0.14,
        },
        { k: "Total Stars", v: `${selectedStudent.totalPoints} pts`, w: CONTENT_WIDTH * 0.13 },
      ];
      let px = MARGIN;
      for (const col of profileCols) {
        doc
          .font("Helvetica")
          .fontSize(7.2)
          .fillColor(COLORS.muted)
          .text(col.k, px, y, { width: col.w - 6, lineBreak: false });
        doc
          .font("Helvetica-Bold")
          .fontSize(9)
          .fillColor(COLORS.ink)
          .text(col.v, px, y + 11, { width: col.w - 6, lineBreak: false });
        px += col.w;
      }
      y += 28;
      drawRule(y, COLORS.hairline, 0.4);
      y += 20;
    } else if (students.length > 0) {
      drawSectionHeading("Class Overview", 44);
      const cols = [
        { label: "Student", w: CONTENT_WIDTH * 0.27, align: "left" as const },
        { label: "Username", w: CONTENT_WIDTH * 0.2, align: "left" as const },
        { label: "Sensory Mode", w: CONTENT_WIDTH * 0.18, align: "left" as const },
        { label: "Completed", w: CONTENT_WIDTH * 0.11, align: "right" as const },
        { label: "Latest Acc.", w: CONTENT_WIDTH * 0.12, align: "right" as const },
        { label: "Total Stars", w: CONTENT_WIDTH * 0.12, align: "right" as const },
      ];

      const drawClassHeader = () => {
        drawGridRow(y, 19, cols, true);
        let x = MARGIN;
        cols.forEach((c) => {
          doc
            .font("Helvetica-Bold")
            .fontSize(7.8)
            .fillColor(COLORS.ink)
            .text(c.label, x + 5, y + 6, { width: c.w - 10, align: c.align, lineBreak: false });
          x += c.w;
        });
        y += 19;
      };

      drawClassHeader();
      students.forEach((st) => {
        ensureSpace(20, drawClassHeader);
        drawGridRow(y, 20, cols);
        const vals = [
          truncateText(st.fullName, 24),
          `@${truncateText(st.username, 16)}`,
          st.calmMode ? "Calm Mode" : "Standard",
          String(st.completedCount),
          st.latestAccuracyPct !== null ? `${st.latestAccuracyPct.toFixed(1)}%` : "--",
          `${st.totalPoints} pts`,
        ];
        let x = MARGIN;
        cols.forEach((c, cIdx) => {
          doc
            .font(cIdx === 0 ? "Helvetica-Bold" : "Helvetica")
            .fontSize(8.2)
            .fillColor(cIdx === 1 ? COLORS.muted : COLORS.ink)
            .text(vals[cIdx] ?? "", x + 5, y + 6, {
              width: c.w - 10,
              align: c.align,
              lineBreak: false,
            });
          x += c.w;
        });
        y += 20;
      });
      y += 20;
    }

    // 5. Activity Performance Breakdown (bordered text-only table)
    drawSectionHeading("Activity Performance Breakdown", 46);
    if (breakdown.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text("No activity performance data available for the selected filter.", MARGIN, y);
      y += 22;
    } else {
      const cols = [
        { label: "Learning Activity", w: CONTENT_WIDTH * 0.44, align: "left" as const },
        { label: "Attempts", w: CONTENT_WIDTH * 0.13, align: "right" as const },
        { label: "Avg Score", w: CONTENT_WIDTH * 0.14, align: "right" as const },
        { label: "Avg Accuracy", w: CONTENT_WIDTH * 0.15, align: "right" as const },
        { label: "Avg Time", w: CONTENT_WIDTH * 0.14, align: "right" as const },
      ];
      const drawBreakdownHeader = () => {
        drawGridRow(y, 19, cols, true);
        let x = MARGIN;
        cols.forEach((c) => {
          doc
            .font("Helvetica-Bold")
            .fontSize(7.8)
            .fillColor(COLORS.ink)
            .text(c.label, x + 5, y + 6, { width: c.w - 10, align: c.align, lineBreak: false });
          x += c.w;
        });
        y += 19;
      };

      drawBreakdownHeader();
      breakdown.forEach((row) => {
        ensureSpace(20, drawBreakdownHeader);
        drawGridRow(y, 20, cols);
        const vals = [
          truncateText(row.activityTitle, 36),
          String(row.attempts),
          row.avgScore.toFixed(0),
          `${row.avgAccuracyPct.toFixed(1)}%`,
          formatDuration(row.avgDurationMs),
        ];
        let x = MARGIN;
        cols.forEach((c, cIdx) => {
          doc
            .font(cIdx === 0 || cIdx === 3 ? "Helvetica-Bold" : "Helvetica")
            .fontSize(8.2)
            .fillColor(COLORS.ink)
            .text(vals[cIdx] ?? "", x + 5, y + 6, {
              width: c.w - 10,
              align: c.align,
              lineBreak: false,
            });
          x += c.w;
        });
        y += 20;
      });
      y += 20;
    }

    // 6. Detailed Progress Records Table (Auto-Paginated)
    drawSectionHeading("Detailed Progress Records", 44);
    if (analytics.recentProgress.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text("No progress records matched the selected filter.", MARGIN, y);
      y += 22;
    } else {
      const cols = [
        { label: "Date", w: CONTENT_WIDTH * 0.11, align: "left" as const },
        { label: "Student", w: CONTENT_WIDTH * 0.12, align: "left" as const },
        { label: "Activity", w: CONTENT_WIDTH * 0.24, align: "left" as const },
        { label: "Diff", w: CONTENT_WIDTH * 0.1, align: "left" as const },
        { label: "Status", w: CONTENT_WIDTH * 0.09, align: "left" as const },
        { label: "Score", w: CONTENT_WIDTH * 0.08, align: "right" as const },
        { label: "Acc %", w: CONTENT_WIDTH * 0.09, align: "right" as const },
        { label: "Time", w: CONTENT_WIDTH * 0.09, align: "right" as const },
        { label: "Speed", w: CONTENT_WIDTH * 0.08, align: "right" as const },
      ];

      const drawProgressHeader = () => {
        drawGridRow(y, 19, cols, true);
        let x = MARGIN;
        cols.forEach((c) => {
          doc
            .font("Helvetica-Bold")
            .fontSize(7.4)
            .fillColor(COLORS.ink)
            .text(c.label, x + 3, y + 6, { width: c.w - 6, align: c.align, lineBreak: false });
          x += c.w;
        });
        y += 19;
      };

      drawProgressHeader();
      analytics.recentProgress.forEach((record) => {
        ensureSpace(19, drawProgressHeader);
        drawGridRow(y, 19, cols);
        const studentName = studentMap.get(record.studentProfileId)?.fullName ?? "Student";
        const vals = [
          record.attemptedAt.slice(0, 10),
          truncateText(studentName, 12),
          truncateText(record.activityTitle, 24),
          record.difficultyLevel,
          record.completionStatus === "COMPLETED" ? "Done" : "In Prog.",
          String(record.score),
          `${record.accuracyPct.toFixed(1)}%`,
          formatDuration(record.durationMs),
          record.feedbackLatencyP95Ms !== null ? `${record.feedbackLatencyP95Ms}ms` : "--",
        ];

        let x = MARGIN;
        cols.forEach((c, cIdx) => {
          doc
            .font(cIdx === 1 || cIdx === 6 ? "Helvetica-Bold" : "Helvetica")
            .fontSize(7.6)
            .fillColor(
              cIdx === 6
                ? COLORS.tealText
                : cIdx === 0 || cIdx === 3
                  ? COLORS.muted
                  : COLORS.ink,
            )
            .text(vals[cIdx] ?? "", x + 3, y + 5.5, {
              width: c.w - 6,
              align: c.align,
              lineBreak: false,
            });
          x += c.w;
        });
        y += 19;
      });
      y += 20;
    }

    // 7. Educator Observation Notes (bordered text-only table)
    drawSectionHeading("Educator Observation Notes", 42);
    if (scopedNotes.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text("No educator observation notes recorded for this scope yet.", MARGIN, y);
      y += 22;
    } else {
      const cols = [
        { label: "Date", w: CONTENT_WIDTH * 0.14, align: "left" as const },
        { label: "Student", w: CONTENT_WIDTH * 0.14, align: "left" as const },
        { label: "Educator", w: CONTENT_WIDTH * 0.18, align: "left" as const },
        { label: "Observation Note", w: CONTENT_WIDTH * 0.54, align: "left" as const },
      ];

      const drawNotesHeader = () => {
        drawGridRow(y, 19, cols, true);
        let x = MARGIN;
        cols.forEach((c) => {
          doc
            .font("Helvetica-Bold")
            .fontSize(7.8)
            .fillColor(COLORS.ink)
            .text(c.label, x + 5, y + 6, { width: c.w - 10, align: c.align, lineBreak: false });
          x += c.w;
        });
        y += 19;
      };

      drawNotesHeader();
      scopedNotes.forEach((note) => {
        const noteColW = cols[3]!.w - 10;
        doc.font("Helvetica").fontSize(8);
        const bodyH = doc.heightOfString(note.content, { width: noteColW });
        const rowH = Math.max(20, Math.ceil(bodyH) + 10);
        ensureSpace(rowH, drawNotesHeader);
        drawGridRow(y, rowH, cols);

        let x = MARGIN;
        doc
          .font("Helvetica")
          .fontSize(7.8)
          .fillColor(COLORS.ink)
          .text(formatShortDate(note.createdAt), x + 5, y + 6, {
            width: cols[0]!.w - 10,
            lineBreak: false,
          });
        x += cols[0]!.w;

        doc
          .font("Helvetica-Bold")
          .fontSize(8)
          .fillColor(COLORS.ink)
          .text(truncateText(note.studentName, 14), x + 5, y + 6, {
            width: cols[1]!.w - 10,
            lineBreak: false,
          });
        x += cols[1]!.w;

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor(COLORS.ink)
          .text(truncateText(note.teacherName, 18), x + 5, y + 6, {
            width: cols[2]!.w - 10,
            lineBreak: false,
          });
        x += cols[2]!.w;

        doc
          .font("Helvetica")
          .fontSize(8)
          .fillColor(COLORS.ink)
          .text(note.content, x + 5, y + 5.5, { width: noteColW });

        y += rowH;
      });
      y += 20;
    }

    // 8. Recent Rewards & Recognition
    drawSectionHeading("Recent Rewards & Recognition", 42);
    if (scopedAwards.length === 0) {
      doc
        .font("Helvetica")
        .fontSize(8.5)
        .fillColor(COLORS.muted)
        .text("No reward awards recorded for this scope yet.", MARGIN, y);
      y += 22;
    } else {
      const cols = [
        { label: "Reward", w: CONTENT_WIDTH * 0.36, align: "left" as const },
        { label: "Type", w: CONTENT_WIDTH * 0.14, align: "left" as const },
        { label: "Student", w: CONTENT_WIDTH * 0.2, align: "left" as const },
        { label: "Points", w: CONTENT_WIDTH * 0.13, align: "right" as const },
        { label: "Awarded On", w: CONTENT_WIDTH * 0.17, align: "right" as const },
      ];

      const drawAwardsHeader = () => {
        drawGridRow(y, 19, cols, true);
        let x = MARGIN;
        cols.forEach((c) => {
          doc
            .font("Helvetica-Bold")
            .fontSize(7.8)
            .fillColor(COLORS.ink)
            .text(c.label, x + 5, y + 6, { width: c.w - 10, align: c.align, lineBreak: false });
          x += c.w;
        });
        y += 19;
      };

      drawAwardsHeader();
      scopedAwards.forEach((award) => {
        ensureSpace(19, drawAwardsHeader);
        drawGridRow(y, 19, cols);
        const vals = [
          truncateText(award.reward.title, 32),
          award.reward.rewardType,
          truncateText(award.studentName, 18),
          `+${award.pointsEarned} pts`,
          formatShortDate(award.awardedAt),
        ];
        let x = MARGIN;
        cols.forEach((c, cIdx) => {
          doc
            .font(cIdx === 0 || cIdx === 3 ? "Helvetica-Bold" : "Helvetica")
            .fontSize(8)
            .fillColor(cIdx === 1 ? COLORS.muted : COLORS.ink)
            .text(vals[cIdx] ?? "", x + 5, y + 5.5, {
              width: c.w - 10,
              align: c.align,
              lineBreak: false,
            });
          x += c.w;
        });
        y += 19;
      });
    }

    // 9. Running Page Footers on Every Page
    const pageRange = doc.bufferedPageRange();
    for (let i = 0; i < pageRange.count; i++) {
      doc.switchToPage(pageRange.start + i);
      const footerY = PAGE_HEIGHT - 36;
      drawRule(footerY - 7, COLORS.hairline, 0.5);
      doc
        .font("Helvetica")
        .fontSize(7.4)
        .fillColor(COLORS.muted)
        .text("Bijak PPDK · USM  —  Student Progress Report", MARGIN, footerY, {
          lineBreak: false,
        });
      doc
        .font("Helvetica-Bold")
        .fontSize(7.4)
        .fillColor(COLORS.teal)
        .text(`Page ${i + 1} of ${pageRange.count}`, MARGIN, footerY, {
          width: CONTENT_WIDTH,
          align: "right",
          lineBreak: false,
        });
    }

    doc.end();
  });
}
