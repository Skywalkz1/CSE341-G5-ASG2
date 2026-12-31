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
}

type Listener = (state: OfflineSyncState) => void;

class OfflineSyncServiceImpl {
  private state: OfflineSyncState = {
    pendingCount: 0,
    isSyncing: false,
    lastError: null,
  };
  private readonly listeners = new Set<Listener>();
  private inFlightSync: Promise<OfflineSyncResponse | null> | null = null;

  private setState(patch: Partial<OfflineSyncState>): void {
    this.state = { ...this.state, ...patch };
    for (const listener of this.listeners) {
      listener(this.state);
    }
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

  async refreshState(): Promise<OfflineSyncState> {
    const pendingCount = await offlineDb.countPendingProgress();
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

  async saveLocally(payload: SubmitProgressRequest): Promise<void> {
    await offlineDb.putPendingProgress({
      clientRecordId: payload.clientRecordId,
      payload,
      queuedAt: new Date().toISOString(),
    });
    const pendingCount = await offlineDb.countPendingProgress();
    this.setState({ pendingCount, lastError: null });
  }

  async getPendingCount(): Promise<number> {
    const pendingCount = await offlineDb.countPendingProgress();
    this.setState({ pendingCount });
    return pendingCount;
  }

  async synchronise(): Promise<OfflineSyncResponse | null> {
    if (this.inFlightSync) return this.inFlightSync;

    const run = async (): Promise<OfflineSyncResponse | null> => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        return null;
      }

      const pending = await offlineDb.listPendingProgress();
      if (pending.length === 0) {
        this.setState({ pendingCount: 0, isSyncing: false, lastError: null });
        return null;
      }

      this.setState({ isSyncing: true, lastError: null });
      try {
        const response = await apiClient.offlineSync({
          records: pending.map((entry) => entry.payload),
        });

        for (const item of response.results) {
          if (item.status === "SYNCED" || item.status === "ALREADY_SYNCED") {
            await offlineDb.deletePendingProgress(item.clientRecordId);
          } else if (item.status === "FAILED") {
            const existing = pending.find((p) => p.clientRecordId === item.clientRecordId);
            if (existing) {
              await offlineDb.putPendingProgress({
                ...existing,
                lastError: item.error ?? "Sync failed",
              });
            }
          }
        }

        const remaining = await offlineDb.countPendingProgress();
        this.setState({
          pendingCount: remaining,
          isSyncing: false,
          lastError: response.summary.failedCount > 0 ? "Some items will retry sync" : null,
        });
        return response;
      } catch {
        const remaining = await offlineDb.countPendingProgress();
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
    await offlineDb.clearAll();
    this.setState({ pendingCount: 0, isSyncing: false, lastError: null });
  }
}

export const offlineSyncService = new OfflineSyncServiceImpl();
