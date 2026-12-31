import { Router } from "express";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { getChildRewards } from "../services/rewardService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("CHILD") are applied to all of /child in api/index.ts.
export const childRoutes = Router();

childRoutes.get(
  "/rewards",
  asyncHandler(async (req, res) => {
    res.json(await getChildRewards(currentUser(req)));
  }),
);
