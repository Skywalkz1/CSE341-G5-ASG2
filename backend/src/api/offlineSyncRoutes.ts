import { offlineSyncRequestSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { currentUser } from "../authentication/rbacMiddleware.js";
import { synchroniseOfflineBatch } from "../offline_sync/offlineSyncService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("CHILD") are applied to /offline-sync in api/index.ts.
export const offlineSyncRoutes = Router();

offlineSyncRoutes.post(
  "/",
  asyncHandler(async (req, res) => {
    const body = offlineSyncRequestSchema.parse(req.body);
    const result = await synchroniseOfflineBatch(currentUser(req), body.records, req.ip ?? null);
    res.json(result);
  }),
);
