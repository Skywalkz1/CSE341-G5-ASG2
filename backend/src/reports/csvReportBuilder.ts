import type { ReportExportFormat } from "@bijak-ppdk/shared";
import { getTeacherAnalytics } from "../services/analyticsService.js";
import { listTeacherStudents } from "../services/studentService.js";

export interface ReportFilter {
  studentProfileId?: string;
  activityId?: string;
  from?: Date;
  to?: Date;
  fromLabel?: string;
  toLabel?: string;
}

export function slugifyFilenamePart(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "class-overview";
}

export function formatDateRangeLabel(fromLabel?: string, toLabel?: string): string {
  if (fromLabel && toLabel) return `${fromLabel} to ${toLabel}`;
  if (fromLabel) return `From ${fromLabel}`;
  if (toLabel) return `Up to ${toLabel}`;
  return "All Time";
}

export function buildExportFilename(
  format: ReportExportFormat,
  scopeLabel: string,
  fromLabel?: string,
  toLabel?: string,
): string {
  const slug = slugifyFilenamePart(scopeLabel);
  const ext = format.toLowerCase();
  const today = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(new Date());
  const datePart =
    fromLabel && toLabel
      ? `${fromLabel}-to-${toLabel}`
      : fromLabel
        ? `from-${fromLabel}`
        : toLabel
          ? `to-${toLabel}`
          : today;
  return `bijak-ppdk-${slug}-${datePart}.${ext}`;
}

const CSV_HEADERS = [
  "Student",
  "Activity",
  "Difficulty",
  "Status",
  "Score",
  "Accuracy (%)",
  "Attempts",
  "Duration (s)",
  "Feedback Latency P95 (ms)",
  "Attempted At (MYT)",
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

function formatDateTimeMyt(iso: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kuala_Lumpur",
    }).formatToParts(new Date(iso));
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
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
        Math.max(0, Math.round(row.durationMs / 1000)),
        row.feedbackLatencyP95Ms ?? "",
        formatDateTimeMyt(row.attemptedAt),
      ]
        .map(escapeCsvCell)
        .join(","),
    );
  }

  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
