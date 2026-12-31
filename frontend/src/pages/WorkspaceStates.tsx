import type { AuditAction, Role } from "@bijak-ppdk/shared";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  GraduationCap,
  Inbox,
  LogOut,
  RefreshCw,
  Shield,
  ShieldAlert,
  Smile,
  UserCog,
} from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "../ui_components/Button";

export function formatDurationMs(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-MY", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16).replace("T", " ");
  }
}

export type DateRangePreset = "ALL" | "7D" | "30D" | "CUSTOM";

function formatYmdMyt(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Kuala_Lumpur",
  }).format(date);
}

export function resolveDateRange(
  preset: DateRangePreset,
  customFrom: string,
  customTo: string,
): { from?: string; to?: string } {
  if (preset === "ALL") return {};
  if (preset === "CUSTOM") {
    return {
      from: customFrom || undefined,
      to: customTo || undefined,
    };
  }
  const now = new Date();
  const days = preset === "7D" ? 6 : 29;
  const start = new Date(now.getTime() - days * 86_400_000);
  return {
    from: formatYmdMyt(start),
    to: formatYmdMyt(now),
  };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TableSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading records"
      className="space-y-3 rounded-[var(--radius-card)] border-2 border-[var(--color-border-decorative)] bg-[var(--color-surface)] p-5"
    >
      <div className="h-6 w-48 rounded-[var(--radius-input)] bg-[var(--color-surface-muted)]" />
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 w-full rounded-[var(--radius-input)] bg-[var(--color-surface-muted)]"
        />
      ))}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border-2 border-dashed border-[var(--color-border-decorative)] bg-[var(--color-surface)] px-6 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[var(--color-border-decorative)] bg-[var(--color-canvas)] text-[var(--color-ink-muted)]">
        <Inbox size={24} strokeWidth={2.25} aria-hidden="true" />
      </div>
      <h2 className="mt-3 text-base font-semibold text-[var(--color-ink)]">{title}</h2>
      <p className="mx-auto mt-1 max-w-[50ch] text-sm text-[var(--color-ink-muted)]">
        {description}
      </p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-card)] border-2 border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-5 py-4 text-[var(--color-danger-text)]"
    >
      <div className="flex items-start gap-3">
        <AlertCircle size={20} strokeWidth={2.25} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p className="text-sm font-semibold">{message}</p>
      </div>
      {onRetry ? (
        <Button size="floor" variant="secondary" onClick={onRetry}>
          <RefreshCw size={16} strokeWidth={2.25} aria-hidden="true" />
          Retry
        </Button>
      ) : null}
    </div>
  );
}

export function RoleBadge({ role }: { role: Role }) {
  if (role === "CHILD") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-sky)] bg-[var(--color-sky-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-sky-text)]">
        <Smile size={14} strokeWidth={2.25} aria-hidden="true" />
        CHILD
      </span>
    );
  }
  if (role === "TEACHER") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-primary-text)]">
        <GraduationCap size={14} strokeWidth={2.25} aria-hidden="true" />
        TEACHER
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3 py-1 text-xs font-semibold text-[var(--color-amber-text)]">
      <Shield size={14} strokeWidth={2.25} aria-hidden="true" />
      ADMIN
    </span>
  );
}

export function AuditActionBadge({ action }: { action: AuditAction }) {
  if (action === "ACCESS_DENIED" || action === "LOGIN_FAILED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-danger)] bg-[var(--color-danger-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-danger-text)]">
        <ShieldAlert size={14} strokeWidth={2.25} aria-hidden="true" />
        {action}
      </span>
    );
  }
  if (action === "LOGIN_SUCCESS" || action === "OFFLINE_SYNC_COMPLETED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-sage-text)]">
        <CheckCircle2 size={14} strokeWidth={2.25} aria-hidden="true" />
        {action}
      </span>
    );
  }
  if (action === "ROLE_UPDATED" || action === "USER_CREATED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-amber-text)]">
        <UserCog size={14} strokeWidth={2.25} aria-hidden="true" />
        {action}
      </span>
    );
  }
  if (action === "LOGOUT") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
        <LogOut size={14} strokeWidth={2.25} aria-hidden="true" />
        {action}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border border-[var(--color-sky)] bg-[var(--color-sky-soft)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-sky-text)]">
      <FileText size={14} strokeWidth={2.25} aria-hidden="true" />
      {action}
    </span>
  );
}
