import { reportExportFormatSchema, uuidSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { z } from "zod";
import { recordAudit } from "../authentication/auditLogger.js";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { buildCsvReport, buildExportFilename } from "../reports/csvReportBuilder.js";
import { buildPdfReport } from "../reports/pdfReportBuilder.js";
import { buildXlsxReport } from "../reports/xlsxReportBuilder.js";
import { listTeacherStudents } from "../services/studentService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("TEACHER", "ADMIN") are applied to /reports in api/index.ts.
export const reportRoutes = Router();

const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.");

const exportQuerySchema = z.object({
  format: reportExportFormatSchema,
  studentProfileId: uuidSchema.optional(),
  activityId: uuidSchema.optional(),
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
});

reportRoutes.get(
  "/export",
  asyncHandler(async (req, res) => {
    const query = exportQuerySchema.parse({
      format: req.query.format,
      studentProfileId: req.query.studentProfileId || undefined,
      activityId: req.query.activityId || undefined,
      from: req.query.from || undefined,
      to: req.query.to || undefined,
    });

    const fromDate = query.from ? new Date(`${query.from}T00:00:00.000+08:00`) : undefined;
    const toDate = query.to ? new Date(`${query.to}T23:59:59.999+08:00`) : undefined;
    if (fromDate && Number.isNaN(fromDate.getTime())) {
      throw new z.ZodError([{ code: "custom", path: ["from"], message: "Invalid start date." }]);
    }
    if (toDate && Number.isNaN(toDate.getTime())) {
      throw new z.ZodError([{ code: "custom", path: ["to"], message: "Invalid end date." }]);
    }
    if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
      throw new z.ZodError([
        { code: "custom", path: ["from"], message: "Start date must be on or before end date." },
      ]);
    }

    const filter = {
      studentProfileId: query.studentProfileId,
      activityId: query.activityId,
      from: fromDate,
      to: toDate,
      fromLabel: query.from,
      toLabel: query.to,
    };

    const actor = currentUser(req);
    let scopeName = "class-overview";
    if (query.studentProfileId) {
      const students = await listTeacherStudents();
      const student = students.find((s) => s.studentProfileId === query.studentProfileId);
      scopeName = student?.fullName ?? query.studentProfileId;
    }
    const filename = buildExportFilename(query.format, scopeName, query.from, query.to);

    await recordAudit({
      actor,
      action: "REPORT_EXPORTED",
      targetType: "REPORT",
      targetId: query.studentProfileId ?? "ALL",
      metadata: {
        format: query.format,
        studentProfileId: query.studentProfileId ?? null,
        activityId: query.activityId ?? null,
        from: query.from ?? null,
        to: query.to ?? null,
      },
      ipAddress: req.ip ?? null,
    });

    if (query.format === "CSV") {
      const csv = await buildCsvReport(filter);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(csv);
      return;
    }

    if (query.format === "XLSX") {
      const xlsx = await buildXlsxReport(filter, {
        fullName: actor.fullName,
        username: actor.username,
      });
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      );
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(xlsx);
      return;
    }

    const pdf = await buildPdfReport(filter, {
      fullName: actor.fullName,
      username: actor.username,
    });
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(pdf);
  }),
);
