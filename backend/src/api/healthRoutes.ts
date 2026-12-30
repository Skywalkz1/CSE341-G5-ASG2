import { isDatabaseReachable } from "@bijak-ppdk/database";
import type { HealthCheckResponse } from "@bijak-ppdk/shared";
import { Router } from "express";
import { asyncHandler } from "./asyncHandler.js";

export const healthRoutes = Router();

healthRoutes.get(
  "/",
  asyncHandler(async (_req, res) => {
    const body: HealthCheckResponse = {
      status: "ok",
      database: (await isDatabaseReachable()) ? "connected" : "disconnected",
      timestamp: new Date().toISOString(),
    };
    res.json(body);
  }),
);
