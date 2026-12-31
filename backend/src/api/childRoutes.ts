import { patchPreferencesRequestSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { getChildRewards } from "../services/rewardService.js";
import { getChildSchedule, updateChildPreferences } from "../services/studentService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("CHILD") are applied to all of /child in api/index.ts.
export const childRoutes = Router();

childRoutes.get(
  "/schedule",
  asyncHandler(async (req, res) => {
    res.json(await getChildSchedule(currentUser(req).id));
  }),
);

childRoutes.patch(
  "/preferences",
  asyncHandler(async (req, res) => {
    const body = patchPreferencesRequestSchema.parse(req.body);
    const preferences = await updateChildPreferences(currentUser(req).id, body);
    res.json({ preferences });
  }),
);

childRoutes.get(
  "/rewards",
  asyncHandler(async (req, res) => {
    res.json(await getChildRewards(currentUser(req)));
  }),
);
