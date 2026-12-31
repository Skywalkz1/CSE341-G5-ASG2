import { BookOpen, Home, SlidersHorizontal, Star } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation, useOutletContext } from "react-router";
import { apiClient } from "../../lib/apiClient";
import { useAuth } from "../../lib/authContext";
import { usePreferences } from "../../lib/preferencesContext";
import { offlineSyncService, type OfflineSyncState } from "../../offline/OfflineSyncService";
import { CalmModeToggle } from "../../ui_components/CalmModeToggle";
import { SyncStatusBadge, type SyncBadgeStatus } from "../../ui_components/SyncStatusBadge";

export interface ChildOutletContext {
  totalPoints: number;
  setTotalPoints: (points: number) => void;
}

export function useChildOutletContext(): ChildOutletContext {
  return useOutletContext<ChildOutletContext>();
}

export function ChildLayout() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { preferences, toggleCalmMode } = usePreferences();
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [totalPoints, setTotalPoints] = useState<number>(0);
  const [syncState, setSyncState] = useState<OfflineSyncState>(() => offlineSyncService.getState());

  const isHome = pathname === "/child" || pathname === "/child/";

  const activeStudentId = user?.studentProfileId ?? undefined;

  const handleSyncNow = useCallback(async () => {
    const result = await offlineSyncService.synchronise(activeStudentId);
    if (result) {
      setTotalPoints(result.summary.newTotalPoints);
    }
  }, [activeStudentId]);

  useEffect(() => {
    const unsubscribe = offlineSyncService.subscribe(setSyncState);
    void offlineSyncService.refreshState(activeStudentId).then((state) => {
      if (state.pendingCount > 0 && (typeof navigator === "undefined" || navigator.onLine)) {
        void handleSyncNow();
      }
    });
    return () => {
      unsubscribe();
      offlineSyncService.cancelScheduledRetry();
    };
  }, [activeStudentId, handleSyncNow]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void handleSyncNow();
    };
    const handleOffline = () => {
      setIsOnline(false);
      offlineSyncService.cancelScheduledRetry();
    };
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [handleSyncNow]);

  useEffect(() => {
    let active = true;
    if (!user || user.role !== "CHILD") return;
    apiClient
      .getChildSchedule()
      .then((res) => {
        if (active) setTotalPoints(res.totalPoints);
        void offlineSyncService.cacheSchedule(res);
      })
      .catch(async () => {
        if (!user.studentProfileId) return;
        const cached = await offlineSyncService.getCachedSchedule(user.studentProfileId);
        if (active && cached) setTotalPoints(cached.totalPoints);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const badgeStatus: SyncBadgeStatus = !isOnline
    ? "offline"
    : syncState.lastError
      ? "error"
      : syncState.pendingCount > 0
        ? "pending"
        : "online";

  return (
    <div className="min-h-screen bg-[var(--color-canvas)] text-[var(--color-ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-[var(--z-topbar)] border-b-2 border-[var(--color-border-decorative)] bg-[var(--color-surface-muted)]">
        <div className="mx-auto flex min-h-[var(--topbar-height)] max-w-[var(--canvas-child-max)] flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            {isHome ? (
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-input)] bg-[var(--color-rail)] text-[var(--color-rail-ink)]">
                  <BookOpen size={20} strokeWidth={2.25} aria-hidden="true" />
                </span>
                <span className="font-display text-lg font-extrabold tracking-tight text-[var(--color-primary-text)]">
                  Bijak PPDK
                </span>
                {user ? (
                  <span className="rounded-[var(--radius-pill)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 py-0.5 font-child text-xs font-semibold text-[var(--color-primary-text)]">
                    {user.fullName}
                  </span>
                ) : null}
              </div>
            ) : (
              <Link
                to="/child"
                data-touch-tier="child"
                className="child-interactive inline-flex min-h-[64px] min-w-[64px] items-center gap-2.5 rounded-[var(--radius-button)] border-2 border-[var(--color-border-interactive)] bg-[var(--color-surface)] px-5 py-3 font-child text-[1.125rem] font-semibold text-[var(--color-ink)] no-underline shadow-[var(--shadow-card)] hover:bg-[var(--color-canvas)]"
              >
                <Home size={22} strokeWidth={2.25} aria-hidden="true" />
                <span>Home</span>
              </Link>
            )}
          </div>

          <nav aria-label="Child workspace" className="flex flex-wrap items-center gap-4">
            <SyncStatusBadge
              status={badgeStatus}
              pendingCount={syncState.pendingCount}
              detailedError={syncState.lastError ?? undefined}
              onRetrySync={() => void handleSyncNow()}
            />
            <CalmModeToggle
              calmMode={preferences.calmMode}
              onToggle={() => void toggleCalmMode()}
            />

            <Link
              to="/child/rewards"
              aria-current={pathname === "/child/rewards" ? "page" : undefined}
              data-touch-tier="floor"
              className={[
                "child-interactive inline-flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-[var(--radius-pill)] border-2 px-3.5 py-2 font-child text-sm font-semibold no-underline transition-colors tabular-nums",
                pathname === "/child/rewards"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
                  : "border-[var(--color-amber)] bg-[var(--color-amber-soft)] text-[var(--color-amber-text)] hover:bg-[var(--color-surface)]",
              ].join(" ")}
            >
              <Star
                size={18}
                strokeWidth={2.25}
                aria-hidden="true"
                className={
                  pathname === "/child/rewards"
                    ? "text-[var(--color-primary-text)]"
                    : "text-[var(--color-amber)]"
                }
              />
              <span>{totalPoints} Stars</span>
            </Link>

            <Link
              to="/child/preferences"
              aria-current={pathname === "/child/preferences" ? "page" : undefined}
              data-touch-tier="floor"
              className={[
                "child-interactive inline-flex min-h-[48px] min-w-[48px] items-center gap-2 rounded-[var(--radius-pill)] border-2 px-3.5 py-2 font-child text-sm font-semibold no-underline transition-colors",
                pathname === "/child/preferences"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary-text)]"
                  : "border-[var(--color-border-interactive)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-canvas)]",
              ].join(" ")}
            >
              <SlidersHorizontal size={18} strokeWidth={2.25} aria-hidden="true" />
              <span>Settings</span>
            </Link>
          </nav>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-[var(--canvas-child-max)] px-5 py-8 sm:px-6">
        <Outlet context={{ totalPoints, setTotalPoints } satisfies ChildOutletContext} />
      </main>
    </div>
  );
}
