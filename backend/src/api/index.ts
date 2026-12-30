import { Router } from "express";
import { requireAuth, requireRole } from "../authentication/rbacMiddleware.js";
import { adminRoutes } from "./adminRoutes.js";
import { authRoutes } from "./authRoutes.js";
import { healthRoutes } from "./healthRoutes.js";

export const apiRouter = Router();

// Public routes. authRoutes protects /me and /logout itself.
apiRouter.use("/health", healthRoutes);
apiRouter.use("/auth", authRoutes);

// Role guards for every other area. They run before any route below, so a new route
// is protected as soon as it is mounted. Slices 4 and 5 add their routers after these.
apiRouter.use(requireAuth());
apiRouter.use(["/child", "/progress", "/offline-sync"], requireRole("CHILD"));
apiRouter.use(["/teacher", "/reports"], requireRole("TEACHER", "ADMIN"));
apiRouter.use("/admin", requireRole("ADMIN"));

apiRouter.use("/admin", adminRoutes);
// Slice 4 and 5: apiRouter.use("/teacher", teacherRoutes); and so on.
