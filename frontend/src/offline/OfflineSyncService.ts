import type {
  ChildScheduleResponse,
  OfflineSyncResponse,
  SubmitProgressRequest,
} from "@bijak-ppdk/shared";
import { apiClient } from "../lib/apiClient";
import { offlineDb } from "./db";

export interface OfflineSyncState {
  pendingCount: number;
  isSyncing: boolean;
  lastError: string | null;
  lastSyncedAt: string | null;
}

const BACKOFF_DELAYS_MS = [5_000, 15_000, 45_000] as const;
const MAX_RECORD_RETRIES = 3;

type Listener = (state: OfflineSyncState) => void;

class OfflineSyncServiceImpl {
  private state: OfflineSyncState = {
    pendingCount: 0,
    isSyncing: false,
    lastError: null,
    lastSyncedAt: null,
  };
  private readonly listeners = new Set<Listener>();
  private inFlightSync: Promise<OfflineSyncResponse | null> | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private consecutiveFailures = 0;

  private setState(patch: Partial<OfflineSyncState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  cancelScheduledRetry(): void {
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private scheduleRetry(studentProfileId?: string): void {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      return;
    }
    this.cancelScheduledRetry();
    const delayIdx = Math.min(
      Math.max(0, this.consecutiveFailures - 1),
      BACKOFF_DELAYS_MS.length - 1,
    );
    const delayMs = BACKOFF_DELAYS_MS[delayIdx]!;
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.synchronise(studentProfileId);
    }, delayMs);
  }

  getState(): OfflineSyncState {
    return this.state;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  async refreshState(studentProfileId?: string): Promise<OfflineSyncState> {
    const pendingCount = await offlineDb.countPendingProgress(studentProfileId);
    this.setState({ pendingCount });
    return this.state;
  }

  async cacheSchedule(schedule: ChildScheduleResponse): Promise<void> {
    await offlineDb.putCachedSchedule({
      studentProfileId: schedule.studentProfileId,
      schedule,
      cachedAt: new Date().toISOString(),
    });
  }

  async getCachedSchedule(studentProfileId: string): Promise<ChildScheduleResponse | null> {
    const entry = await offlineDb.getCachedSchedule(studentProfileId);
    return entry?.schedule ?? null;
  }

  async markCachedAssignmentCompleted(
    studentProfileId: string,
    assignmentId: string | null,
    pointsEarned = 0,
  ): Promise<ChildScheduleResponse | null> {
    const cached = await this.getCachedSchedule(studentProfileId);
    if (!cached) return null;

    const updated: ChildScheduleResponse = {
      ...cached,
      totalPoints: cached.totalPoints + pointsEarned,
      assignments: cached.assignments.map((item) =>
        assignmentId && item.assignmentId === assignmentId ? { ...item, isCompleted: true } : item,
      ),
    };
    await this.cacheSchedule(updated);
    return updated;
  }

  async saveLocally(payload: SubmitProgressRequest, studentProfileId?: string): Promise<void> {
    await offlineDb.putPendingProgress({
      clientRecordId: payload.clientRecordId,
      studentProfileId,
      payload,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
    });
    const pendingCount = await offlineDb.countPendingProgress(studentProfileId);
    this.setState({ pendingCount, lastError: null });
  }

  async getPendingCount(studentProfileId?: string): Promise<number> {
    const pendingCount = await offlineDb.countPendingProgress(studentProfileId);
    this.setState({ pendingCount });
    return pendingCount;
  }

  async synchronise(studentProfileId?: string): Promise<OfflineSyncResponse | null> {
    if (this.inFlightSync) return this.inFlightSync;

    const run = async (): Promise<OfflineSyncResponse | null> => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        this.cancelScheduledRetry();
        return null;
      }

      const pending = await offlineDb.listPendingProgress(studentProfileId);
      if (pending.length === 0) {
        this.consecutiveFailures = 0;
        this.cancelScheduledRetry();
        this.setState({ pendingCount: 0, isSyncing: false, lastError: null });
        return null;
      }

      this.setState({ isSyncing: true, lastError: null });
      try {
        const response = await apiClient.offlineSync({
          records: pending.map((entry) => entry.payload),
        });

        let shouldRetry = false;
        for (const item of response.results) {
          if (item.status === "SYNCED" || item.status === "ALREADY_SYNCED") {
            await offlineDb.deletePendingProgress(item.clientRecordId);
          } else if (item.status === "FAILED") {
            const existing = pending.find((p) => p.clientRecordId === item.clientRecordId);
            if (existing) {
              const nextRetryCount = (existing.retryCount ?? 0) + 1;
              if (nextRetryCount < MAX_RECORD_RETRIES) {
                shouldRetry = true;
              }
              await offlineDb.putPendingProgress({
                ...existing,
                retryCount: nextRetryCount,
                lastError: item.error ?? "Sync failed",
              });
            }
          }
        }

        const remaining = await offlineDb.countPendingProgress(studentProfileId);
        if (response.summary.failedCount > 0) {
          this.consecutiveFailures += 1;
          if (shouldRetry) {
            this.scheduleRetry(studentProfileId);
          } else {
            this.cancelScheduledRetry();
          }
          this.setState({
            pendingCount: remaining,
            isSyncing: false,
            lastError: shouldRetry
              ? "Some items will retry sync"
              : "Some items could not be synced after retries",
          });
        } else {
          this.consecutiveFailures = 0;
          this.cancelScheduledRetry();
          this.setState({
            pendingCount: remaining,
            isSyncing: false,
            lastError: null,
            lastSyncedAt: new Date().toISOString(),
          });
        }
        return response;
      } catch {
        this.consecutiveFailures += 1;
        this.scheduleRetry(studentProfileId);
        const remaining = await offlineDb.countPendingProgress(studentProfileId);
        this.setState({
          pendingCount: remaining,
          isSyncing: false,
          lastError: "Will retry sync",
        });
        return null;
      } finally {
        this.inFlightSync = null;
      }
    };

    this.inFlightSync = run();
    return this.inFlightSync;
  }

  async clearAll(): Promise<void> {
    this.cancelScheduledRetry();
    this.consecutiveFailures = 0;
    await offlineDb.clearAll();
    this.setState({ pendingCount: 0, isSyncing: false, lastError: null, lastSyncedAt: null });
  }
}

export const offlineSyncService = new OfflineSyncServiceImpl();
