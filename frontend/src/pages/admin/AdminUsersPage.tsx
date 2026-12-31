import type { Role, UserDTO } from "@bijak-ppdk/shared";
import { ROLES } from "@bijak-ppdk/shared";
import { CheckCircle2, UserPlus } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { ApiError, apiClient } from "../../lib/apiClient";
import { gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import { EmptyState, ErrorBanner, RoleBadge, TableSkeleton } from "../WorkspaceStates";

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("CHILD");
  const [creating, setCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();

  useGSAP(
    () => {
      if (!motionAllowed) return;

      gsap.from("[data-gsap='admin-section']", {
        y: 10,
        autoAlpha: 0.01,
        stagger: 0.06,
        duration: 0.35,
        ease: "power2.out",
        clearProps: "transform,opacity,visibility",
      });
    },
    { scope: containerRef, dependencies: [motionAllowed], revertOnUpdate: true },
  );

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAdminUsers();
      setUsers(res.users);
    } catch {
      setError("Could not load user directory. Please retry.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!fullName.trim() || !username.trim() || password.length < 8) {
      setError("Enter full name, username, and a password of at least 8 characters.");
      return;
    }

    setCreating(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiClient.createAdminUser({
        fullName: fullName.trim(),
        username: username.trim(),
        password,
        role,
      });
      setUsers((prev) => [...prev, res.user]);
      setFullName("");
      setUsername("");
      setPassword("");
      setRole("CHILD");
      setStatusMsg(`Created account @${res.user.username} (${res.user.role}).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create user account.");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdateUser = async (target: UserDTO, patch: { role?: Role; isActive?: boolean }) => {
    setUpdatingId(target.id);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await apiClient.updateAdminUserRole(target.id, patch);
      setUsers((prev) => prev.map((u) => (u.id === target.id ? res.user : u)));
      setStatusMsg(
        `Updated @${res.user.username} (${res.user.role} · ${res.user.isActive !== false ? "Active" : "Inactive"}).`,
      );
    } catch {
      setError(`Could not update @${target.username}.`);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div ref={containerRef} className="space-y-6">
      <div data-gsap="admin-section">
        <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
          User Directory
        </h1>
        <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
          Manage PPDK accounts, RBAC roles, and account status. Every change writes an immutable
          audit entry.
        </p>
      </div>

      {error ? <ErrorBanner message={error} onRetry={() => void loadUsers()} /> : null}

      {statusMsg ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-[var(--radius-input)] border-2 border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-4 py-3 text-sm font-semibold text-[var(--color-sage-text)]"
        >
          <CheckCircle2 size={18} strokeWidth={2.25} aria-hidden="true" />
          <span>{statusMsg}</span>
        </div>
      ) : null}

      {/* Inline Create User Form */}
      <form
        data-gsap="admin-section"
        onSubmit={handleCreateUser}
        className="rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5"
      >
        <h2 className="font-display text-base font-bold text-[var(--color-ink)]">Create Account</h2>
        <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
          Creating a CHILD account automatically initializes their StudentProfile,
          LearningPreferences, and VisualSchedule.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5 xl:items-end">
          <div>
            <label
              htmlFor="new-user-fullname"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Full Name
            </label>
            <input
              id="new-user-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Nadia"
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-user-username"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Username
            </label>
            <input
              id="new-user-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. nadia_student"
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-user-password"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Password
            </label>
            <input
              id="new-user-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-ink)]"
            />
          </div>

          <div>
            <label
              htmlFor="new-user-role"
              className="block text-xs font-semibold text-[var(--color-ink-muted)]"
            >
              Role
            </label>
            <select
              id="new-user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="floor"
            loading={creating}
            loadingLabel="Creating..."
          >
            <UserPlus size={18} strokeWidth={2.25} aria-hidden="true" />
            Create User
          </Button>
        </div>
      </form>

      {/* Directory Table */}
      {loading ? (
        <TableSkeleton rows={4} />
      ) : users.length === 0 ? (
        <EmptyState
          title="No user accounts found"
          description="Use the form above to add learners, teachers, or administrators."
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
              <tr className="border-b-2 border-[var(--color-border-decorative)]">
                <th scope="col" className="px-4 py-3.5">
                  Name &amp; Username
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Current Role
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Status
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Assign Role
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Account Access
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-decorative)]">
              {users.map((u) => {
                const isActive = u.isActive !== false;
                const isBusy = updatingId === u.id;
                return (
                  <tr key={u.id} className="hover:bg-[var(--color-canvas)]">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[var(--color-ink)]">{u.fullName}</p>
                      <p className="font-mono text-xs text-[var(--color-ink-muted)]">
                        {u.username}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <RoleBadge role={u.role} />
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={[
                          "inline-flex rounded-[var(--radius-pill)] border px-3 py-1 text-xs font-semibold",
                          isActive
                            ? "border-[var(--color-sage)] bg-[var(--color-sage-soft)] text-[var(--color-sage-text)]"
                            : "border-[var(--color-border-decorative)] bg-[var(--color-disabled-bg)] text-[var(--color-disabled-text)]",
                        ].join(" ")}
                      >
                        {isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Change role for ${u.username}`}
                        value={u.role}
                        disabled={isBusy}
                        onChange={(e) => void handleUpdateUser(u, { role: e.target.value as Role })}
                        className="min-h-[48px] rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-ink)]"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        size="floor"
                        variant={isActive ? "secondary" : "sage"}
                        disabled={isBusy}
                        onClick={() => void handleUpdateUser(u, { isActive: !isActive })}
                      >
                        {isActive ? "Deactivate" : "Activate"}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
