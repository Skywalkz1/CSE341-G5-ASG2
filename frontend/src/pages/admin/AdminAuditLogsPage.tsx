import type { AuditAction, AuditLogEntryDTO } from "@bijak-ppdk/shared";
import { AUDIT_ACTIONS } from "@bijak-ppdk/shared";
import { Lock, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiClient } from "../../lib/apiClient";
import { gsap, useGSAP } from "../../lib/gsap";
import { useMotionAllowed } from "../../lib/useMotionAllowed";
import { Button } from "../../ui_components/Button";
import {
  AuditActionBadge,
  EmptyState,
  ErrorBanner,
  formatDateTime,
  RoleBadge,
  TableSkeleton,
} from "../WorkspaceStates";

export function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntryDTO[]>([]);
  const [actionFilter, setActionFilter] = useState<AuditAction | "">("");
  const [limit, setLimit] = useState<number>(50);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const motionAllowed = useMotionAllowed();

  useGSAP(
    () => {
      if (!motionAllowed) return;

      gsap.from("[data-gsap='audit-section']", {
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

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.getAdminAuditLogs({
        action: actionFilter || undefined,
        limit,
      });
      setLogs(res.logs);
    } catch {
      setError("Could not load audit trail right now. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [actionFilter, limit]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  return (
    <div ref={containerRef} className="space-y-6">
      <div data-gsap="audit-section" className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-[1.75rem] font-bold leading-[1.3] text-[var(--color-ink)]">
            System Audit Logs
          </h1>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            Accountability record for sign-ins, RBAC denials (ACCESS_DENIED), role updates,
            assignments, and exports.
          </p>
        </div>

        <span className="inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-surface)] px-4 py-2 text-xs font-semibold text-[var(--color-ink-muted)]">
          <Lock size={15} strokeWidth={2.25} aria-hidden="true" />
          Append-Only · Read-Only
        </span>
      </div>

      {/* Filter Bar */}
      <section
        data-gsap="audit-section"
        aria-label="Audit log filters"
        className="flex flex-wrap items-end gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-4"
      >
        <div className="min-w-[220px] flex-1">
          <label
            htmlFor="audit-action-filter"
            className="block text-xs font-semibold text-[var(--color-ink-muted)]"
          >
            Filter by action
          </label>
          <select
            id="audit-action-filter"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value as AuditAction | "")}
            className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)]"
          >
            <option value="">All Actions</option>
            {AUDIT_ACTIONS.map((action) => (
              <option key={action} value={action}>
                {action}
              </option>
            ))}
          </select>
        </div>

        <div className="w-[140px]">
          <label
            htmlFor="audit-limit"
            className="block text-xs font-semibold text-[var(--color-ink-muted)]"
          >
            Rows
          </label>
          <select
            id="audit-limit"
            value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            className="mt-1 min-h-[48px] w-full rounded-[var(--radius-input)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-3 py-2 text-sm font-medium text-[var(--color-ink)] tabular-nums"
          >
            <option value={25}>25</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>

        <Button variant="secondary" size="floor" onClick={() => void loadLogs()}>
          <RefreshCw size={16} strokeWidth={2.25} aria-hidden="true" />
          Refresh
        </Button>
      </section>

      {error ? <ErrorBanner message={error} onRetry={() => void loadLogs()} /> : null}

      {loading ? (
        <TableSkeleton rows={5} />
      ) : logs.length === 0 ? (
        <EmptyState
          title="No audit events match this filter"
          description="Select All Actions to inspect the complete system accountability trail."
          action={
            <Button variant="secondary" size="floor" onClick={() => setActionFilter("")}>
              Show All Actions
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="sticky top-0 bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-ink-muted)]">
              <tr className="border-b-2 border-[var(--color-border-decorative)]">
                <th scope="col" className="px-4 py-3.5">
                  Timestamp
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Action
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Actor
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Role
                </th>
                <th scope="col" className="px-4 py-3.5">
                  Target
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border-decorative)]">
              {logs.map((entry) => (
                <tr key={entry.id} className="hover:bg-[var(--color-canvas)]">
                  <td className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--color-ink-muted)] tabular-nums">
                    {formatDateTime(entry.timestamp)}
                  </td>
                  <td className="px-4 py-3.5">
                    <AuditActionBadge action={entry.action} />
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[var(--color-ink)]">
                    {entry.actorUsername ?? "anonymous"}
                  </td>
                  <td className="px-4 py-3.5">
                    {entry.actorRole ? (
                      <RoleBadge role={entry.actorRole} />
                    ) : (
                      <span className="text-xs text-[var(--color-ink-muted)]">--</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-[var(--color-ink-muted)]">
                    <span className="font-semibold text-[var(--color-ink)]">
                      {entry.targetType}
                    </span>
                    {entry.targetId ? ` · ${entry.targetId}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
