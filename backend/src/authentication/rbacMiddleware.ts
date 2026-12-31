import type { Role, UserDTO } from "@bijak-ppdk/shared";
import type { Request, RequestHandler } from "express";
import { asyncHandler } from "../api/asyncHandler.js";
import { HttpError } from "../httpError.js";
import { recordAudit } from "./auditLogger.js";
import { verifyToken } from "./authService.js";

declare module "express-serve-static-core" {
  interface Request {
    user?: UserDTO;
  }
}

/** The signed-in user. Only call this in routes that run after requireAuth(). */
export function currentUser(req: Request): UserDTO {
  if (!req.user) throw new HttpError(401, "UNAUTHORIZED", "Authentication required.");
  return req.user;
}

/** 401 unless the request carries a valid token for an active account. */
export function requireAuth(): RequestHandler {
  return asyncHandler(async (req, _res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) {
      throw new HttpError(401, "UNAUTHORIZED", "Authentication required.");
    }
    const user = await verifyToken(token);
    if (!user) throw new HttpError(401, "UNAUTHORIZED", "Invalid or expired session.");
    req.user = user;
    next();
  });
}

/** 403, with an ACCESS_DENIED audit entry, unless the user has one of the given roles. */
export function requireRole(...allowedRoles: Role[]): RequestHandler {
  return asyncHandler(async (req, _res, next) => {
    const user = currentUser(req);
    if (!allowedRoles.includes(user.role)) {
      await denyAccess(
        req,
        { requiredRoles: allowedRoles },
        `Role ${user.role} is not permitted to access this resource.`,
      );
    }
    next();
  });
}

/**
 * For routes with a student id in the path: a child may only reach their own records.
 * Teachers and admins pass through, so combine this with requireRole().
 */
export function enforceChildOwnership(paramName = "studentProfileId"): RequestHandler {
  return asyncHandler(async (req, _res, next) => {
    const user = currentUser(req);
    if (user.role === "CHILD" && req.params[paramName] !== user.studentProfileId) {
      await denyAccess(
        req,
        { reason: "NOT_OWNER" },
        "You are not permitted to access another student's records.",
      );
    }
    next();
  });
}

async function denyAccess(
  req: Request,
  details: Record<string, string | string[]>,
  message: string,
): Promise<never> {
  // Query strings are left out because they may contain personal data.
  const path = `${req.baseUrl}${req.path}`.replace(/(.)\/$/, "$1");
  await recordAudit({
    actor: currentUser(req),
    action: "ACCESS_DENIED",
    targetType: "ROUTE",
    targetId: path,
    metadata: { method: req.method, path: path.slice(0, 500), ...details },
    ipAddress: req.ip ?? null,
  });
  throw new HttpError(403, "FORBIDDEN", message);
}
