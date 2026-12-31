import PDFDocument from "pdfkit";
import { getTeacherAnalytics } from "../services/analyticsService.js";
import { listTeacherStudents } from "../services/studentService.js";
import type { ReportFilter } from "./csvReportBuilder.js";

function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${rem}s`;
}

export async function buildPdfReport(filter: ReportFilter = {}): Promise<Buffer> {
  const [analytics, students] = await Promise.all([
    getTeacherAnalytics(filter, 200),
    listTeacherStudents(),
  ]);

  const studentNames = new Map(students.map((s) => [s.studentProfileId, s.fullName]));
  const selectedStudentName = filter.studentProfileId
    ? (studentNames.get(filter.studentProfileId) ?? filter.studentProfileId)
    : "All Students";

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks: Buffer[] = [];

    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.fontSize(20).fillColor("#24332A").text("Bijak PPDK — Student Progress Report");
    doc
      .moveDown(0.3)
      .fontSize(10)
      .fillColor("#4B5563")
      .text(`Generated: ${new Date().toISOString()}`)
      .text(`Student Scope: ${selectedStudentName}`);

    doc.moveDown(1);
    doc.fontSize(13).fillColor("#24332A").text("Summary Metrics");
    doc.moveDown(0.3);
    doc
      .fontSize(10.5)
      .fillColor("#1F2937")
      .text(`Total Attempts: ${analytics.totalAttempts}`)
      .text(`Average Accuracy: ${analytics.avgAccuracyPct.toFixed(1)}%`)
      .text(`Average Completion Time: ${formatDuration(analytics.avgDurationMs)}`)
      .text(
        `Average Feedback Latency (P95): ${
          analytics.avgFeedbackLatencyP95Ms !== null
            ? `${analytics.avgFeedbackLatencyP95Ms.toFixed(1)} ms`
            : "N/A"
        }`,
      );

    doc.moveDown(1);
    doc.fontSize(13).fillColor("#24332A").text("Recent Progress Records");
    doc.moveDown(0.4);

    if (analytics.recentProgress.length === 0) {
      doc.fontSize(10).fillColor("#6B7280").text("No progress records matched the selected filter.");
    } else {
      for (const record of analytics.recentProgress) {
        const studentLabel = studentNames.get(record.studentProfileId) ?? record.studentProfileId;
        const dateLabel = record.attemptedAt.slice(0, 10);
        doc
          .fontSize(10)
          .fillColor("#111827")
          .text(
            `${dateLabel} | ${studentLabel} | ${record.activityTitle} (${record.difficultyLevel}) — Score: ${record.score}, Accuracy: ${record.accuracyPct}%, Time: ${formatDuration(record.durationMs)}`,
          );
        doc.moveDown(0.2);
      }
    }

    doc.end();
  });
}
