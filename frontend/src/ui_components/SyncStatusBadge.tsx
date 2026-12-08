import { AlertCircle, RefreshCw, Wifi, WifiOff } from "lucide-react";

export type SyncBadgeStatus = "online" | "offline" | "pending" | "error";

export interface SyncStatusBadgeProps {
  status: SyncBadgeStatus;
  pendingCount?: number;
  onRetrySync?: () => void;
  detailedError?: string;
}

export function SyncStatusBadge({
  status,
  pendingCount = 0,
  onRetrySync,
  detailedError,
}: SyncStatusBadgeProps) {
  if (status === "pending") {
    return (
      <button
        type="button"
        onClick={onRetrySync}
        data-touch-tier="floor"
        className="child-interactive inline-flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--color-sky)] bg-[var(--color-sky-soft)] px-4 py-2 text-sm font-semibold text-[var(--color-sky-text)] hover:bg-[var(--color-surface)]"
      >
        <RefreshCw size={18} strokeWidth={2.25} aria-hidden="true" />
        <span className="tabular-nums">Sync Now ({pendingCount})</span>
      </button>
    );
  }

  if (status === "offline") {
    return (
      <span
        role="status"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--color-amber)] bg-[var(--color-amber-soft)] px-4 py-2 text-sm font-semibold text-[var(--color-amber-text)]"
      >
        <WifiOff size={18} strokeWidth={2.25} aria-hidden="true" />
        <span>
          {pendingCount > 0
            ? `Offline · ${pendingCount} saved on tablet`
            : "Offline · Saved on tablet"}
        </span>
      </span>
    );
  }

  if (status === "error") {
    return (
      <span
        role="status"
        className="inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-pill)] border-2 border-[var(--color-terracotta)] bg-[var(--color-terracotta-soft)] px-4 py-2 text-sm font-semibold text-[var(--color-terracotta-text)]"
      >
        <AlertCircle size={18} strokeWidth={2.25} aria-hidden="true" />
        <span>{detailedError ?? "Will retry sync"}</span>
      </span>
    );
  }

  return (
    <span
      role="status"
      className="inline-flex min-h-[48px] items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-sage)] bg-[var(--color-sage-soft)] px-3.5 py-2 text-sm font-semibold text-[var(--color-sage-text)]"
    >
      <Wifi size={18} strokeWidth={2.25} aria-hidden="true" />
      <span>Online</span>
    </span>
  );
}
