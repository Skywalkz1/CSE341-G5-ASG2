import type { Role } from "@bijak-ppdk/shared";
import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../lib/authContext";

export function getRoleHomePath(role: Role): string {
  if (role === "CHILD") return "/child";
  if (role === "TEACHER") return "/teacher";
  return "/admin/users";
}

interface RoleGuardProps {
  allowedRoles: readonly Role[];
  children: ReactNode;
}

export function RoleGuard({ allowedRoles, children }: RoleGuardProps) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--color-canvas)] p-6">
        <div
          role="status"
          className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] px-8 py-6 font-child text-base font-semibold text-[var(--color-ink-muted)]"
        >
          Opening your workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }

  return <>{children}</>;
}
