import { loginRequestSchema, registerRequestSchema } from "@bijak-ppdk/shared";
import { Router } from "express";
import { recordAudit } from "../authentication/auditLogger.js";
import { getCurrentSession, login, register } from "../authentication/authService.js";
import { currentUser, requireAuth } from "../authentication/rbacMiddleware.js";
import { asyncHandler } from "./asyncHandler.js";

export const authRoutes = Router();

authRoutes.post(
  "/register",
  asyncHandler(async (req, res) => {
    const payload = registerRequestSchema.parse(req.body);
    res.status(201).json(await register(payload, req.ip ?? null));
  }),
);

authRoutes.post(
  "/login",
  asyncHandler(async (req, res) => {
    const credentials = loginRequestSchema.parse(req.body);
    res.json(await login(credentials, req.ip ?? null));
  }),
);

authRoutes.get(
  "/me",
  requireAuth(),
  asyncHandler(async (req, res) => {
    res.json(await getCurrentSession(currentUser(req)));
  }),
);

authRoutes.post(
  "/logout",
  requireAuth(),
  asyncHandler(async (req, res) => {
    const user = currentUser(req);
    await recordAudit({
      actor: user,
      action: "LOGOUT",
      targetType: "USER",
      targetId: user.id,
      ipAddress: req.ip ?? null,
    });
    res.json({ ok: true });
  }),
);
