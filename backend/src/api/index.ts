import { Router } from "express";
import { requireAuth, requireRole } from "../authentication/rbacMiddleware.js";
import { activityRoutes } from "./activityRoutes.js";
import { adminRoutes } from "./adminRoutes.js";
import { authRoutes } from "./authRoutes.js";
import { childRoutes } from "./childRoutes.js";
import { healthRoutes } from "./healthRoutes.js";
import { offlineSyncRoutes } from "./offlineSyncRoutes.js";
import { progressRoutes } from "./progressRoutes.js";
import { reportRoutes } from "./reportRoutes.js";
import { teacherRoutes } from "./teacherRoutes.js";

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

apiRouter.use("/activities", activityRoutes);
apiRouter.use("/child", childRoutes);
apiRouter.use("/progress", progressRoutes);
apiRouter.use("/offline-sync", offlineSyncRoutes);
apiRouter.use("/teacher", teacherRoutes);
apiRouter.use("/reports", reportRoutes);
apiRouter.use("/admin", adminRoutes);
