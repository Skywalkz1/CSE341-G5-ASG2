import { Router } from "express";
import { listActivities } from "../services/assignmentService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() is applied before /activities in api/index.ts (accessible by CHILD, TEACHER, ADMIN).
export const activityRoutes = Router();

activityRoutes.get(
  "/",
  asyncHandler(async (_req, res) => {
    res.json({ activities: await listActivities() });
  }),
);
