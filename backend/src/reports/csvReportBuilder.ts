import { getTeacherAnalytics } from "../services/analyticsService.js";
import { listTeacherStudents } from "../services/studentService.js";

export interface ReportFilter {
  studentProfileId?: string;
  activityId?: string;
}

const CSV_HEADERS = [
  "Student",
  "Activity",
  "Difficulty",
  "Status",
  "Score",
  "Accuracy (%)",
  "Attempts",
  "Duration (ms)",
  "Feedback Latency P95 (ms)",
  "Attempted At",
  "Synced At",
];

function escapeCsvCell(raw: string | number | null | undefined): string {
  if (raw === null || raw === undefined) return "";
  let value = String(raw);
  // Neutralize spreadsheet formula injection in Excel/Sheets
  if (/^[=+\-@\t\r]/.test(value)) {
    value = `'${value}`;
  }
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export async function buildCsvReport(filter: ReportFilter = {}): Promise<string> {
  const [analytics, students] = await Promise.all([
    getTeacherAnalytics(filter, 500),
    listTeacherStudents(),
  ]);

  const studentNames = new Map(students.map((s) => [s.studentProfileId, s.fullName]));

  const lines: string[] = [CSV_HEADERS.map(escapeCsvCell).join(",")];
  for (const row of analytics.recentProgress) {
    lines.push(
      [
        studentNames.get(row.studentProfileId) ?? row.studentProfileId,
        row.activityTitle,
        row.difficultyLevel,
        row.completionStatus,
        row.score,
        row.accuracyPct,
        row.attemptsCount,
        row.durationMs,
        row.feedbackLatencyP95Ms ?? "",
        row.attemptedAt,
        row.syncedAt,
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  return `${lines.join("\r\n")}\r\n`;
}
