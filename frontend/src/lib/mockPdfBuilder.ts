import type {
  ProgressRecordSummaryDTO,
  RewardAwardDTO,
  TeacherAnalyticsResponse,
  TeacherNoteDTO,
  TeacherStudentSummaryDTO,
} from "@bijak-ppdk/shared";

export interface MockPdfActor {
  fullName: string;
  username: string;
}

export interface MockPdfScopedNote extends TeacherNoteDTO {
  studentName: string;
}

export interface MockPdfScopedAward extends RewardAwardDTO {
  studentName: string;
}

export interface MockPdfReportData {
  actor?: MockPdfActor;
  analytics: TeacherAnalyticsResponse;
  students: TeacherStudentSummaryDTO[];
  selectedStudent?: TeacherStudentSummaryDTO;
  selectedActivityTitle?: string;
  dateRangeLabel?: string;
  notes: MockPdfScopedNote[];
  awards: MockPdfScopedAward[];
  generatedAt?: Date;
}

interface ActivityAggregate {
  activityTitle: string;
  attempts: number;
  avgAccuracyPct: number;
  avgDurationMs: number;
  avgScore: number;
}

type Rgb = readonly [number, number, number];

const COLORS = {
  teal: [0, 0, 0] as Rgb,
  tealText: [0, 0, 0] as Rgb,
  ink: [0, 0, 0] as Rgb,
  muted: [0, 0, 0] as Rgb,
  headerWash: [1, 1, 1] as Rgb,
  barTrack: [229 / 255, 229 / 255, 229 / 255] as Rgb,
  hairline: [212 / 255, 212 / 255, 212 / 255] as Rgb,
} as const;

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 44;
const CONTENT_W = PAGE_W - MARGIN * 2;
const SAFE_BOTTOM_Y = PAGE_H - 64;

function n(val: number): string {
  return Number(val.toFixed(2)).toString();
}

function rgbStr(c: Rgb): string {
  return `${c[0].toFixed(3)} ${c[1].toFixed(3)} ${c[2].toFixed(3)}`;
}

function sanitizeAscii(input: string): string {
  return input
    .replace(/\s*[\u2014\u2013]\s*/g, " - ")
    .replace(/\s*[\u00B7\u2022]\s*/g, " - ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ");
}

function escapePdfLiteral(input: string): string {
  return sanitizeAscii(input)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

/** Approximate Helvetica text width in points for clean alignment & wrapping. */
function estimateTextWidth(text: string, fontSize: number, bold = false): number {
  const clean = sanitizeAscii(text);
  let units = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i]!;
    if ("ilI1.,:;|!'` ".includes(ch)) units += 0.28;
    else if ("fjrt()[]/\\-".includes(ch)) units += 0.36;
    else if ("mwMW@#%&".includes(ch)) units += 0.82;
    else if (ch >= "A" && ch <= "Z") units += 0.66;
    else units += 0.54;
  }
  return units * fontSize * (bold ? 1.05 : 1.0);
}

function wrapTextToWidth(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  const words = sanitizeAscii(text).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [""];
  const lines: string[] = [];
  let current = words[0]!;
  for (let i = 1; i < words.length; i++) {
    const next = `${current} ${words[i]}`;
    if (estimateTextWidth(next, fontSize, bold) <= maxWidth) {
      current = next;
    } else {
      lines.push(current);
      current = words[i]!;
    }
  }
  lines.push(current);
  return lines;
}

function truncateText(text: string, maxChars: number): string {
  const clean = sanitizeAscii(text);
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(0, maxChars - 3))}...`;
}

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

/** Lightweight multi-page PDF 1.4 canvas for clean editorial layouts. */
class PdfCanvas {
  private pages: string[][] = [[]];
  private pageIndex = 0;

  private ops(): string[] {
    return this.pages[this.pageIndex]!;
  }

  private py(topY: number): number {
    return PAGE_H - topY;
  }

  addPage(): void {
    this.pages.push([]);
    this.pageIndex = this.pages.length - 1;
  }

  getPageCount(): number {
    return this.pages.length;
  }

  setActivePage(idx: number): void {
    this.pageIndex = idx;
  }

  fillRect(x: number, y: number, w: number, h: number, fill: Rgb): void {
    this.ops().push(
      `q ${rgbStr(fill)} rg ${n(x)} ${n(this.py(y + h))} ${n(w)} ${n(h)} re f Q`,
    );
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke: Rgb, lineWidth = 0.5): void {
    this.ops().push(
      `q ${rgbStr(stroke)} RG ${n(lineWidth)} w ${n(x1)} ${n(this.py(y1))} m ${n(x2)} ${n(this.py(y2))} l S Q`,
    );
  }

  text(
    str: string,
    x: number,
    yTop: number,
    opts: {
      size?: number;
      bold?: boolean;
      color?: Rgb;
      width?: number;
      align?: "left" | "right" | "center";
    } = {},
  ): void {
    const size = opts.size ?? 8.5;
    const bold = opts.bold ?? false;
    const color = opts.color ?? COLORS.ink;
    const align = opts.align ?? "left";

    let drawX = x;
    if (opts.width !== undefined && align !== "left") {
      const estW = estimateTextWidth(str, size, bold);
      if (align === "right") {
        drawX = x + Math.max(0, opts.width - estW);
      } else if (align === "center") {
        drawX = x + Math.max(0, (opts.width - estW) / 2);
      }
    }

    const baselineY = this.py(yTop + size * 0.82);
    const fontKey = bold ? "/F2" : "/F1";
    this.ops().push(
      `q ${rgbStr(color)} rg BT ${fontKey} ${n(size)} Tf 1 0 0 1 ${n(drawX)} ${n(baselineY)} Tm (${escapePdfLiteral(str)}) Tj ET Q`,
    );
  }

  serialize(): string {
    const pageCount = this.pages.length;
    const kidRefs: string[] = [];
    const pageAndStreamObjects: string[] = [];

    for (let i = 0; i < pageCount; i++) {
      const pageObjId = 5 + i * 2;
      const contentObjId = 6 + i * 2;
      kidRefs.push(`${pageObjId} 0 R`);

      const stream = this.pages[i]!.join("\n");
      pageAndStreamObjects.push(
        `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(PAGE_W)} ${n(PAGE_H)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
      );
      pageAndStreamObjects.push(
        `${contentObjId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
      );
    }

    const objects = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      `2 0 obj\n<< /Type /Pages /Kids [${kidRefs.join(" ")}] /Count ${pageCount} >>\nendobj\n`,
      "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
      ...pageAndStreamObjects,
    ];

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(pdf.length);
      pdf += obj;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    return pdf;
  }
}

export function buildProfessionalMockPdf(data: MockPdfReportData): string {
  const { analytics, students, selectedStudent, selectedActivityTitle, actor } = data;
  const generatedAt = data.generatedAt ?? new Date();
  const reportRef = buildReportRef(generatedAt);
  const studentMap = new Map(students.map((s) => [s.studentProfileId, s]));
  const breakdown = computeActivityBreakdown(analytics.recentProgress);

  const canvas = new PdfCanvas();
  let y = MARGIN;

  const ensureSpace = (needed: number, onNewPage?: () => void) => {
    if (y + needed > SAFE_BOTTOM_Y) {
      canvas.addPage();
      y = MARGIN;
      if (onNewPage) onNewPage();
    }
  };

  const drawRule = (yPos: number, color: Rgb = COLORS.hairline, width = 0.5) => {
    canvas.line(MARGIN, yPos, MARGIN + CONTENT_W, yPos, color, width);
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
    canvas.line(x, yTop, x, yTop + rowH, COLORS.ink, 0.5);
    for (const c of cols) {
      x += c.w;
      canvas.line(x, yTop, x, yTop + rowH, COLORS.ink, 0.5);
    }
  };

  const drawSectionHeading = (title: string, minBodySpace = 52) => {
    ensureSpace(18 + minBodySpace);
    canvas.text(title, MARGIN, y, { size: 10.5, bold: true, color: COLORS.teal });
    y += 18;
  };

  // 1. Clean Institutional Letterhead (consistent with website "Bijak PPDK · USM")
  canvas.text("Bijak PPDK · USM", MARGIN, y, { size: 15, bold: true, color: COLORS.teal });
  canvas.text("Student Progress Report", MARGIN, y + 20, {
    size: 10.5,
    bold: true,
    color: COLORS.ink,
  });
  canvas.text("Pertubuhan Pemulihan Dalam Komuniti (PPDK) USM", MARGIN, y + 34, {
    size: 8.2,
    color: COLORS.muted,
  });

  const scopeLabel = selectedStudent ? "Individual Student" : "Class Overview";
  canvas.text(`Ref: ${reportRef}`, MARGIN, y + 2, {
    size: 8,
    color: COLORS.muted,
    width: CONTENT_W,
    align: "right",
  });
  canvas.text(`Generated: ${formatDisplayDateTime(generatedAt.toISOString())}`, MARGIN, y + 14, {
    size: 8,
    color: COLORS.muted,
    width: CONTENT_W,
    align: "right",
  });
  canvas.text(`Scope: ${scopeLabel}`, MARGIN, y + 26, {
    size: 8,
    bold: true,
    color: COLORS.ink,
    width: CONTENT_W,
    align: "right",
  });

  y += 50;
  drawRule(y, COLORS.teal, 1.2);
  y += 11;

  // 2. Inline Scope Metadata Grid (2 rows x 3 columns, no truncation)
  const preparedBy = actor ? `${actor.fullName} (@${actor.username})` : "PPDK Educator";
  const studentScopeLabel = selectedStudent
    ? `${selectedStudent.fullName} (@${selectedStudent.username})`
    : `All Students (${students.length} enrolled)`;
  const activityScopeLabel = selectedActivityTitle ?? "All Learning Activities";

  const metaRows = [
    [
      { k: "Prepared By", v: preparedBy },
      { k: "Student Scope", v: studentScopeLabel },
      { k: "Activity Scope", v: activityScopeLabel },
    ],
    [
      { k: "Date Range", v: data.dateRangeLabel ?? "All Time" },
      { k: "Records", v: `${analytics.totalAttempts} progress records` },
    ],
  ];
  const metaColW = CONTENT_W / 3;
  for (const row of metaRows) {
    let maxRowH = 22;
    row.forEach((item, idx) => {
      const mx = MARGIN + idx * metaColW;
      const colInnerW = metaColW - 10;
      canvas.text(item.k, mx, y, { size: 7.2, color: COLORS.muted });
      const wrapped = wrapTextToWidth(item.v, colInnerW, 8.4, true);
      wrapped.forEach((line, lIdx) => {
        canvas.text(line, mx, y + 10.5 + lIdx * 10.5, {
          size: 8.4,
          bold: true,
          color: COLORS.ink,
        });
      });
      maxRowH = Math.max(maxRowH, 10.5 + wrapped.length * 10.5 + 6);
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
  const kpiW = CONTENT_W / kpis.length;
  kpis.forEach((kpi, idx) => {
    const kx = MARGIN + idx * kpiW;
    canvas.text(kpi.label, kx, y + 2, { size: 6.8, bold: true, color: COLORS.muted });
    canvas.text(kpi.value, kx, y + 13, { size: 14.5, bold: true, color: kpi.color });
    canvas.text(kpi.sub, kx, y + 31, { size: 7.4, color: COLORS.muted });
  });

  y += stripH + 22;

  // 4. Student Profile Summary OR Class Overview
  if (selectedStudent) {
    drawSectionHeading("Student Profile", 42);
    const profileCols = [
      { k: "Student", v: selectedStudent.fullName, w: CONTENT_W * 0.22 },
      { k: "Username", v: `@${selectedStudent.username}`, w: CONTENT_W * 0.18 },
      {
        k: "Sensory Mode",
        v: selectedStudent.calmMode ? "Calm Mode" : "Standard Mode",
        w: CONTENT_W * 0.18,
      },
      { k: "Completed", v: `${selectedStudent.completedCount} activities`, w: CONTENT_W * 0.15 },
      {
        k: "Latest Accuracy",
        v:
          selectedStudent.latestAccuracyPct !== null
            ? `${selectedStudent.latestAccuracyPct.toFixed(1)}%`
            : "--",
        w: CONTENT_W * 0.14,
      },
      { k: "Total Stars", v: `${selectedStudent.totalPoints} pts`, w: CONTENT_W * 0.13 },
    ];
    let px = MARGIN;
    for (const col of profileCols) {
      canvas.text(col.k, px, y, { size: 7.2, color: COLORS.muted });
      canvas.text(col.v, px, y + 11, { size: 9, bold: true, color: COLORS.ink });
      px += col.w;
    }
    y += 28;
    drawRule(y, COLORS.hairline, 0.4);
    y += 20;
  } else if (students.length > 0) {
    drawSectionHeading("Class Overview", 44);
    const cols = [
      { label: "Student", w: CONTENT_W * 0.27, align: "left" as const },
      { label: "Username", w: CONTENT_W * 0.2, align: "left" as const },
      { label: "Sensory Mode", w: CONTENT_W * 0.18, align: "left" as const },
      { label: "Completed", w: CONTENT_W * 0.11, align: "right" as const },
      { label: "Latest Acc.", w: CONTENT_W * 0.12, align: "right" as const },
      { label: "Total Stars", w: CONTENT_W * 0.12, align: "right" as const },
    ];

    const drawClassHeader = () => {
      drawGridRow(y, 19, cols, true);
      let x = MARGIN;
      cols.forEach((c) => {
        canvas.text(c.label, x + 5, y + 6, {
          size: 7.8,
          bold: true,
          color: COLORS.ink,
          width: c.w - 10,
          align: c.align,
        });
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
        canvas.text(vals[cIdx] ?? "", x + 5, y + 6, {
          size: 8.2,
          bold: cIdx === 0,
          color: cIdx === 1 ? COLORS.muted : COLORS.ink,
          width: c.w - 10,
          align: c.align,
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
    canvas.text("No activity performance data available for the selected filter.", MARGIN, y, {
      size: 8.5,
      color: COLORS.muted,
    });
    y += 22;
  } else {
    const cols = [
      { label: "Learning Activity", w: CONTENT_W * 0.44, align: "left" as const },
      { label: "Attempts", w: CONTENT_W * 0.13, align: "right" as const },
      { label: "Avg Score", w: CONTENT_W * 0.14, align: "right" as const },
      { label: "Avg Accuracy", w: CONTENT_W * 0.15, align: "right" as const },
      { label: "Avg Time", w: CONTENT_W * 0.14, align: "right" as const },
    ];
    const drawBreakdownHeader = () => {
      drawGridRow(y, 19, cols, true);
      let x = MARGIN;
      cols.forEach((c) => {
        canvas.text(c.label, x + 5, y + 6, {
          size: 7.8,
          bold: true,
          color: COLORS.ink,
          width: c.w - 10,
          align: c.align,
        });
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
        canvas.text(vals[cIdx] ?? "", x + 5, y + 6, {
          size: 8.2,
          bold: cIdx === 0 || cIdx === 3,
          color: COLORS.ink,
          width: c.w - 10,
          align: c.align,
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
    canvas.text("No progress records matched the selected filter.", MARGIN, y, {
      size: 8.5,
      color: COLORS.muted,
    });
    y += 22;
  } else {
    const cols = [
      { label: "Date", w: CONTENT_W * 0.11, align: "left" as const },
      { label: "Student", w: CONTENT_W * 0.12, align: "left" as const },
      { label: "Activity", w: CONTENT_W * 0.24, align: "left" as const },
      { label: "Diff", w: CONTENT_W * 0.1, align: "left" as const },
      { label: "Status", w: CONTENT_W * 0.09, align: "left" as const },
      { label: "Score", w: CONTENT_W * 0.08, align: "right" as const },
      { label: "Acc %", w: CONTENT_W * 0.09, align: "right" as const },
      { label: "Time", w: CONTENT_W * 0.09, align: "right" as const },
      { label: "Speed", w: CONTENT_W * 0.08, align: "right" as const },
    ];

    const drawProgressHeader = () => {
      drawGridRow(y, 19, cols, true);
      let x = MARGIN;
      cols.forEach((c) => {
        canvas.text(c.label, x + 3, y + 6, {
          size: 7.4,
          bold: true,
          color: COLORS.ink,
          width: c.w - 6,
          align: c.align,
        });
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
        canvas.text(vals[cIdx] ?? "", x + 3, y + 5.5, {
          size: 7.6,
          bold: cIdx === 1 || cIdx === 6,
          color:
            cIdx === 6
              ? COLORS.tealText
              : cIdx === 0 || cIdx === 3
                ? COLORS.muted
                : COLORS.ink,
          width: c.w - 6,
          align: c.align,
        });
        x += c.w;
      });
      y += 19;
    });
    y += 20;
  }

  // 7. Educator Observation Notes (bordered text-only table)
  drawSectionHeading("Educator Observation Notes", 42);
  if (data.notes.length === 0) {
    canvas.text("No educator observation notes recorded for this scope yet.", MARGIN, y, {
      size: 8.5,
      color: COLORS.muted,
    });
    y += 22;
  } else {
    const cols = [
      { label: "Date", w: CONTENT_W * 0.14, align: "left" as const },
      { label: "Student", w: CONTENT_W * 0.14, align: "left" as const },
      { label: "Educator", w: CONTENT_W * 0.18, align: "left" as const },
      { label: "Observation Note", w: CONTENT_W * 0.54, align: "left" as const },
    ];

    const drawNotesHeader = () => {
      drawGridRow(y, 19, cols, true);
      let x = MARGIN;
      cols.forEach((c) => {
        canvas.text(c.label, x + 5, y + 6, {
          size: 7.8,
          bold: true,
          color: COLORS.ink,
          width: c.w - 10,
          align: c.align,
        });
        x += c.w;
      });
      y += 19;
    };

    drawNotesHeader();
    data.notes.slice(0, 10).forEach((note) => {
      const noteColW = cols[3]!.w - 10;
      const wrapped = wrapTextToWidth(note.content, noteColW, 8, false);
      const rowH = Math.max(20, wrapped.length * 10.5 + 10);
      ensureSpace(rowH, drawNotesHeader);
      drawGridRow(y, rowH, cols);

      let x = MARGIN;
      canvas.text(formatShortDate(note.createdAt), x + 5, y + 6, {
        size: 7.8,
        color: COLORS.ink,
        width: cols[0]!.w - 10,
      });
      x += cols[0]!.w;

      canvas.text(truncateText(note.studentName, 14), x + 5, y + 6, {
        size: 8,
        bold: true,
        color: COLORS.ink,
        width: cols[1]!.w - 10,
      });
      x += cols[1]!.w;

      canvas.text(truncateText(note.teacherName, 18), x + 5, y + 6, {
        size: 8,
        color: COLORS.ink,
        width: cols[2]!.w - 10,
      });
      x += cols[2]!.w;

      wrapped.forEach((line, lIdx) => {
        canvas.text(line, x + 5, y + 5.5 + lIdx * 10.5, {
          size: 8,
          color: COLORS.ink,
        });
      });

      y += rowH;
    });
    y += 20;
  }

  // 8. Recent Rewards & Recognition
  drawSectionHeading("Recent Rewards & Recognition", 42);
  if (data.awards.length === 0) {
    canvas.text("No reward awards recorded for this scope yet.", MARGIN, y, {
      size: 8.5,
      color: COLORS.muted,
    });
    y += 22;
  } else {
    const cols = [
      { label: "Reward", w: CONTENT_W * 0.36, align: "left" as const },
      { label: "Type", w: CONTENT_W * 0.14, align: "left" as const },
      { label: "Student", w: CONTENT_W * 0.2, align: "left" as const },
      { label: "Points", w: CONTENT_W * 0.13, align: "right" as const },
      { label: "Awarded On", w: CONTENT_W * 0.17, align: "right" as const },
    ];

    const drawAwardsHeader = () => {
      drawGridRow(y, 19, cols, true);
      let x = MARGIN;
      cols.forEach((c) => {
        canvas.text(c.label, x + 5, y + 6, {
          size: 7.8,
          bold: true,
          color: COLORS.ink,
          width: c.w - 10,
          align: c.align,
        });
        x += c.w;
      });
      y += 19;
    };

    drawAwardsHeader();
    data.awards.slice(0, 12).forEach((award) => {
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
        canvas.text(vals[cIdx] ?? "", x + 5, y + 5.5, {
          size: 8,
          bold: cIdx === 0 || cIdx === 3,
          color: cIdx === 1 ? COLORS.muted : COLORS.ink,
          width: c.w - 10,
          align: c.align,
        });
        x += c.w;
      });
      y += 19;
    });
  }

  // 9. Running Page Footers on Every Page
  const totalPages = canvas.getPageCount();
  for (let i = 0; i < totalPages; i++) {
    canvas.setActivePage(i);
    const footerY = PAGE_H - 36;
    drawRule(footerY - 7, COLORS.hairline, 0.5);
    canvas.text("Bijak PPDK · USM  —  Student Progress Report", MARGIN, footerY, {
      size: 7.4,
      color: COLORS.muted,
    });
    canvas.text(`Page ${i + 1} of ${totalPages}`, MARGIN, footerY, {
      size: 7.4,
      bold: true,
      color: COLORS.teal,
      width: CONTENT_W,
      align: "right",
    });
  }

  return canvas.serialize();
}
