import {
  auditActionSchema,
  createUserRequestSchema,
  updateUserRoleRequestSchema,
  uuidSchema,
} from "@bijak-ppdk/shared";
import { Router } from "express";
import { z } from "zod";
import { currentUser } from "../authentication/rbacMiddleware.js";
import {
  createUserAccount,
  getAuditLogs,
  getUserAccounts,
  updateUserAccount,
} from "../services/adminService.js";
import { asyncHandler } from "./asyncHandler.js";

// requireAuth() and requireRole("ADMIN") are applied to all of /admin in api/index.ts.
export const adminRoutes = Router();

const auditLogQuerySchema = z.object({
  action: auditActionSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

adminRoutes.get(
  "/users",
  asyncHandler(async (_req, res) => {
    res.json({ users: await getUserAccounts() });
  }),
);

adminRoutes.post(
  "/users",
  asyncHandler(async (req, res) => {
    const body = createUserRequestSchema.parse(req.body);
    const user = await createUserAccount(body, currentUser(req), req.ip ?? null);
    res.status(201).json({ user });
  }),
);

adminRoutes.patch(
  "/users/:userId/role",
  asyncHandler(async (req, res) => {
    const userId = uuidSchema.parse(req.params.userId);
    const body = updateUserRoleRequestSchema.parse(req.body);
    const user = await updateUserAccount(userId, body, currentUser(req), req.ip ?? null);
    res.json({ user });
  }),
);

adminRoutes.get(
  "/audit-logs",
  asyncHandler(async (req, res) => {
    res.json({ logs: await getAuditLogs(auditLogQuerySchema.parse(req.query)) });
  }),
);
