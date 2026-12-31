import { grantRewardRequestSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { getRewardCatalogue, grantRewardToStudent } from "../services/rewardService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("TEACHER", "ADMIN") are applied to all of /teacher in api/index.ts.
export const teacherRoutes = Router();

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
