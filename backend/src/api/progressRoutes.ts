import { submitProgressRequestSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { submitProgress } from "../services/progressService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("CHILD") are applied to /progress in api/index.ts.
export const progressRoutes = Router();

progressRoutes.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = submitProgressRequestSchema.parse(req.body);
    const result = await submitProgress(currentUser(req), body, req.ip ?? null);
    res.status(result.status === "CREATED" ? 201 : 200).json(result);
  }),
);
