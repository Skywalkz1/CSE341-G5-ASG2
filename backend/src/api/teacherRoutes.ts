import {
  createAssignmentRequestSchema,
  createTeacherNoteRequestSchema,
  grantRewardRequestSchema,
  reorderScheduleRequestSchema,
  uuidSchema,
} from "@bijak-ppdk/shared";
import { Router } from "express";
import { z } from "zod";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { getTeacherAnalytics } from "../services/analyticsService.js";
import {
  assignActivity,
  getStudentSchedule,
  removeAssignment,
  reorderStudentSchedule,
} from "../services/assignmentService.js";
import { getRewardCatalogue, grantRewardToStudent } from "../services/rewardService.js";
import {
  addNoteForStudent,
  listNotesForStudent,
  listTeacherStudents,
} from "../services/studentService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("TEACHER", "ADMIN") are applied to all of /teacher in api/index.ts.
export const teacherRoutes = Router();

const analyticsQuerySchema = z.object({
  studentProfileId: uuidSchema.optional(),
  activityId: uuidSchema.optional(),
});

teacherRoutes.get(
  "/students",
  asyncHandler(async (_req, res) => {
    res.json({ students: await listTeacherStudents() });
  }),
);

teacherRoutes.get(
  "/analytics",
  asyncHandler(async (req, res) => {
    const query = analyticsQuerySchema.parse({
      studentProfileId: req.query.studentProfileId || undefined,
      activityId: req.query.activityId || undefined,
    });
    res.json(await getTeacherAnalytics(query));
  }),
);

teacherRoutes.post(
  "/assignments",
  asyncHandler(async (req, res) => {
    const body = createAssignmentRequestSchema.parse(req.body);
    const assignment = await assignActivity(currentUser(req), body, req.ip ?? null);
    res.status(201).json({ assignment });
  }),
);

teacherRoutes.get(
  "/schedules/:studentProfileId",
  asyncHandler(async (req, res) => {
    const studentProfileId = uuidSchema.parse(req.params.studentProfileId);
    res.json({ assignments: await getStudentSchedule(studentProfileId) });
  }),
);

teacherRoutes.patch(
  "/schedules/:studentProfileId/reorder",
  asyncHandler(async (req, res) => {
    const studentProfileId = uuidSchema.parse(req.params.studentProfileId);
    const body = reorderScheduleRequestSchema.parse(req.body);
    const assignments = await reorderStudentSchedule(
      currentUser(req),
      studentProfileId,
      body.orderedAssignmentIds,
      req.ip ?? null,
    );
    res.json({ assignments });
  }),
);

teacherRoutes.delete(
  "/assignments/:assignmentId",
  asyncHandler(async (req, res) => {
    const assignmentId = uuidSchema.parse(req.params.assignmentId);
    await removeAssignment(assignmentId);
    res.json({ deleted: true });
  }),
);

teacherRoutes.get(
  "/students/:studentProfileId/notes",
  asyncHandler(async (req, res) => {
    const studentProfileId = uuidSchema.parse(req.params.studentProfileId);
    res.json({ notes: await listNotesForStudent(studentProfileId) });
  }),
);

teacherRoutes.post(
  "/students/:studentProfileId/notes",
  asyncHandler(async (req, res) => {
    const studentProfileId = uuidSchema.parse(req.params.studentProfileId);
    const body = createTeacherNoteRequestSchema.parse(req.body);
    const note = await addNoteForStudent(
      studentProfileId,
      currentUser(req),
      body.content,
      req.ip ?? null,
    );
    res.status(201).json({ note });
  }),
);

teacherRoutes.get(
  "/rewards",
  asyncHandler(async (_req, res) => {
    res.json({ rewards: await getRewardCatalogue() });
  }),
);

teacherRoutes.post(
  "/rewards/award",
  asyncHandler(async (req, res) => {
    const body = grantRewardRequestSchema.parse(req.body);
    const result = await grantRewardToStudent(body, currentUser(req), req.ip ?? null);
    res.status(201).json(result);
  }),
);
