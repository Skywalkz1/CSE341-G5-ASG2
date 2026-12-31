import type { ProgressRecordSummaryDTO, TeacherStudentSummaryDTO } from "@bijak-ppdk/shared";
import { getTeacherAnalytics } from "../services/analyticsService.js";
import { listActivities } from "../services/assignmentService.js";
import { listRewardAwardsForStudent } from "../services/rewardService.js";
import { listNotesForStudent, listTeacherStudents } from "../services/studentService.js";
import { formatDateRangeLabel, type ReportFilter } from "./csvReportBuilder.js";
import type { ReportActorInfo } from "./pdfReportBuilder.js";

type CellValue = string | number | null | undefined;

interface SheetSpec {
  name: string;
  rows: { cells: CellValue[]; style?: number }[];
  freezeTopRow?: boolean;
}

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createStoredZip(entries: { name: string; data: Uint8Array }[]): Uint8Array {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const checksum = crc32(data);

    const local = new Uint8Array(30 + nameBytes.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    local.set(nameBytes, 30);
    local.set(data, 30 + nameBytes.length);
    localParts.push(local);

    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralSize = centralParts.reduce((sum, p) => sum + p.length, 0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const total = offset + centralSize + eocd.length;
  const out = new Uint8Array(total);
  let pos = 0;
  for (const p of localParts) {
    out.set(p, pos);
    pos += p.length;
  }
  for (const p of centralParts) {
    out.set(p, pos);
    pos += p.length;
  }
  out.set(eocd, pos);
  return out;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colLetter(index: number): string {
  let n = index + 1;
  let out = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

function buildWorksheetXml(sheet: SheetSpec): string {
  const maxCols = sheet.rows.reduce((m, r) => Math.max(m, r.cells.length), 1);
  const colWidths = new Array<number>(maxCols).fill(12);
  for (const row of sheet.rows) {
    row.cells.forEach((cell, idx) => {
      if (cell === null || cell === undefined) return;
      const len = String(cell).length;
      if (len + 4 > colWidths[idx]!) {
        colWidths[idx] = Math.min(52, len + 4);
      }
    });
  }

  const colsXml = colWidths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join("");

  const viewXml = sheet.freezeTopRow
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : `<sheetViews><sheetView workbookViewId="0"/></sheetViews>`;

  const rowsXml = sheet.rows
    .map((row, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = row.cells
        .map((cell, cIdx) => {
          if (cell === null || cell === undefined || cell === "") return "";
          const ref = `${colLetter(cIdx)}${rowNum}`;
          const styleAttr = row.style !== undefined ? ` s="${row.style}"` : "";
          if (typeof cell === "number" && Number.isFinite(cell)) {
            return `<c r="${ref}"${styleAttr}><v>${cell}</v></c>`;
          }
          let text = String(cell);
          if (/^[=+\-@\t\r]/.test(text)) {
            text = `'${text}`;
          }
          return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t>${escapeXml(text)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${viewXml}
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
}

function buildStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="10"/><color rgb="FF182224"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF182224"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FF183D3B"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF3EFE6"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left/><right/><top/><bottom style="thin"><color rgb="FF183D3B"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
  </cellXfs>
</styleSheet>`;
}

function buildWorkbookZip(sheets: SheetSpec[]): Uint8Array {
  const encoder = new TextEncoder();
  const contentTypesOverrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("");

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${contentTypesOverrides}
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const sheetsXml = sheets
    .map(
      (s, i) =>
        `<sheet name="${escapeXml(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
    )
    .join("");

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetsXml}</sheets>
</workbook>`;

  const wbRelsItems = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join("");

  const wbRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${wbRelsItems}
  <Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const entries: { name: string; data: Uint8Array }[] = [
    { name: "[Content_Types].xml", data: encoder.encode(contentTypesXml) },
    { name: "_rels/.rels", data: encoder.encode(rootRelsXml) },
    { name: "xl/workbook.xml", data: encoder.encode(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", data: encoder.encode(wbRelsXml) },
    { name: "xl/styles.xml", data: encoder.encode(buildStylesXml()) },
    ...sheets.map((s, i) => ({
      name: `xl/worksheets/sheet${i + 1}.xml`,
      data: encoder.encode(buildWorksheetXml(s)),
    })),
  ];

  return createStoredZip(entries);
}

function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${String(rem).padStart(2, "0")}s`;
}

function formatDateTimeMyt(iso: string): string {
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

function computeActivityBreakdown(records: ProgressRecordSummaryDTO[]) {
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
      avgScore: b.count > 0 ? Number((b.scoreSum / b.count).toFixed(1)) : 0,
      avgAccuracyPct: b.count > 0 ? Number((b.accSum / b.count).toFixed(1)) : 0,
      avgDurationMs: b.count > 0 ? Math.round(b.durSum / b.count) : 0,
    }))
    .sort((a, b) => b.attempts - a.attempts);
}

export async function buildXlsxReport(
  filter: ReportFilter = {},
  actor?: ReportActorInfo,
): Promise<Buffer> {
  const [analytics, students, activities] = await Promise.all([
    getTeacherAnalytics(filter, 500),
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

  const scopedNotes = notesArrays
    .flat()
    .filter((n) => inRange(n.createdAt))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const scopedAwards = awardsArrays
    .flat()
    .filter((a) => inRange(a.awardedAt))
    .sort((a, b) => b.awardedAt.localeCompare(a.awardedAt));

  const breakdown = computeActivityBreakdown(analytics.recentProgress);
  const completedCount = analytics.recentProgress.filter(
    (r) => r.completionStatus === "COMPLETED",
  ).length;
  const completionPct =
    analytics.recentProgress.length > 0
      ? Math.round((completedCount / analytics.recentProgress.length) * 100)
      : 0;

  const sheets: SheetSpec[] = [
    {
      name: "Overview",
      rows: [
        { cells: ["Bijak PPDK - USM", "Student Progress Report"], style: 2 },
        { cells: ["Field", "Value"], style: 1 },
        { cells: ["Organization", "Pertubuhan Pemulihan Dalam Komuniti (PPDK) USM"] },
        {
          cells: [
            "Prepared By",
            actor ? `${actor.fullName} (${actor.username})` : "PPDK Educator",
          ],
        },
        { cells: ["Generated On", formatDateTimeMyt(new Date().toISOString())] },
        { cells: ["Scope", selectedStudent ? "Individual Student" : "Class Overview"] },
        {
          cells: [
            "Student Scope",
            selectedStudent
              ? `${selectedStudent.fullName} (${selectedStudent.username})`
              : `All Students (${students.length} enrolled)`,
          ],
        },
        {
          cells: [
            "Activity Scope",
            selectedActivity
              ? selectedActivity.title
              : filter.activityId
                ? filter.activityId
                : "All Learning Activities",
          ],
        },
        { cells: ["Date Range", formatDateRangeLabel(filter.fromLabel, filter.toLabel)] },
        { cells: ["Records Included", analytics.totalAttempts] },
        { cells: [] },
        { cells: ["Summary Metric", "Value"], style: 1 },
        { cells: ["Total Attempts", analytics.totalAttempts] },
        { cells: ["Completed (%)", completionPct] },
        { cells: ["Average Accuracy (%)", Number(analytics.avgAccuracyPct.toFixed(1))] },
        { cells: ["Average Completion Time", formatDuration(analytics.avgDurationMs)] },
        {
          cells: [
            "Feedback Latency P95 (ms)",
            analytics.avgFeedbackLatencyP95Ms !== null
              ? Number(analytics.avgFeedbackLatencyP95Ms.toFixed(1))
              : "N/A",
          ],
        },
      ],
    },
    {
      name: selectedStudent ? "Student Profile" : "Students",
      freezeTopRow: true,
      rows: [
        {
          cells: [
            "Student",
            "Username",
            "Sensory Mode",
            "Completed Activities",
            "Latest Accuracy (%)",
            "Total Stars (pts)",
          ],
          style: 1,
        },
        ...targetStudents.map((st) => ({
          cells: [
            st.fullName,
            st.username,
            st.calmMode ? "Calm Mode" : "Standard",
            st.completedCount,
            st.latestAccuracyPct !== null ? Number(st.latestAccuracyPct.toFixed(1)) : null,
            st.totalPoints,
          ],
        })),
      ],
    },
    {
      name: "Activity Breakdown",
      freezeTopRow: true,
      rows: [
        {
          cells: [
            "Learning Activity",
            "Attempts",
            "Average Score",
            "Average Accuracy (%)",
            "Average Duration",
          ],
          style: 1,
        },
        ...(breakdown.length === 0
          ? [{ cells: ["No activity performance data available for the selected filter."] }]
          : breakdown.map((b) => ({
              cells: [
                b.activityTitle,
                b.attempts,
                b.avgScore,
                b.avgAccuracyPct,
                formatDuration(b.avgDurationMs),
              ],
            }))),
      ],
    },
    {
      name: "Progress Records",
      freezeTopRow: true,
      rows: [
        {
          cells: [
            "Student",
            "Activity",
            "Difficulty",
            "Status",
            "Score",
            "Accuracy (%)",
            "Attempts",
            "Duration (ms)",
            "Duration",
            "Feedback Latency P95 (ms)",
            "Attempted At",
            "Synced At",
          ],
          style: 1,
        },
        ...analytics.recentProgress.map((r) => ({
          cells: [
            studentMap.get(r.studentProfileId)?.fullName ?? r.studentProfileId,
            r.activityTitle,
            r.difficultyLevel,
            r.completionStatus,
            r.score,
            r.accuracyPct,
            r.attemptsCount,
            r.durationMs,
            formatDuration(r.durationMs),
            r.feedbackLatencyP95Ms,
            formatDateTimeMyt(r.attemptedAt),
            formatDateTimeMyt(r.syncedAt),
          ],
        })),
      ],
    },
    {
      name: "Observation Notes",
      freezeTopRow: true,
      rows: [
        { cells: ["Student", "Educator", "Recorded At", "Observation Note"], style: 1 },
        ...(scopedNotes.length === 0
          ? [{ cells: ["No educator observation notes recorded for this scope yet."] }]
          : scopedNotes.map((note) => ({
              cells: [
                note.studentName,
                note.teacherName,
                formatDateTimeMyt(note.createdAt),
                note.content,
              ],
            }))),
      ],
    },
    {
      name: "Rewards",
      freezeTopRow: true,
      rows: [
        { cells: ["Reward", "Type", "Student", "Points Earned", "Awarded At"], style: 1 },
        ...(scopedAwards.length === 0
          ? [{ cells: ["No reward awards recorded for this scope yet."] }]
          : scopedAwards.map((award) => ({
              cells: [
                award.reward.title,
                award.reward.rewardType,
                award.studentName,
                award.pointsEarned,
                formatDateTimeMyt(award.awardedAt),
              ],
            }))),
      ],
    },
  ];

  return Buffer.from(buildWorkbookZip(sheets));
}
