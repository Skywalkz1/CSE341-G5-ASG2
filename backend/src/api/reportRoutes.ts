import { reportExportFormatSchema, uuidSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { z } from "zod";
import { recordAudit } from "../authentication/auditLogger.js";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { buildCsvReport } from "../reports/csvReportBuilder.js";
import { buildPdfReport } from "../reports/pdfReportBuilder.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("TEACHER", "ADMIN") are applied to /reports in api/index.ts.
export const reportRoutes = Router();

const exportQuerySchema = z.object({
  format: reportExportFormatSchema,
  studentProfileId: uuidSchema.optional(),
  activityId: uuidSchema.optional(),
});

reportRoutes.get(
  "/export",
  asyncHandler(async (req, res) => {
    const query = exportQuerySchema.parse({
      format: req.query.format,
      studentProfileId: req.query.studentProfileId || undefined,
      activityId: req.query.activityId || undefined,
    });

    const filter = {
      studentProfileId: query.studentProfileId,
      activityId: query.activityId,
    };

    await recordAudit({
      actor: currentUser(req),
      action: "REPORT_EXPORTED",
      targetType: "REPORT",
      targetId: query.studentProfileId ?? "ALL",
      metadata: {
        format: query.format,
        studentProfileId: query.studentProfileId ?? null,
        activityId: query.activityId ?? null,
      },
      ipAddress: req.ip ?? null,
    });

    if (query.format === "CSV") {
      const csv = await buildCsvReport(filter);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader("Content-Disposition", 'attachment; filename="bijak-ppdk-report.csv"');
      res.send(csv);
      return;
    }

    const pdf = await buildPdfReport(filter);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", 'attachment; filename="bijak-ppdk-report.pdf"');
    res.send(pdf);
  }),
);
