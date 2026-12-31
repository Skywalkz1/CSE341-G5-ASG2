import type { ChildScheduleResponse, SubmitProgressRequest } from "@bijak-ppdk/shared";
import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export interface CachedScheduleEntry {
  studentProfileId: string;
  schedule: ChildScheduleResponse;
  cachedAt: string;
}

export interface PendingProgressEntry {
  clientRecordId: string;
  studentProfileId?: string;
  payload: SubmitProgressRequest;
  queuedAt: string;
  retryCount?: number;
  lastError?: string;
}

interface BijakOfflineDB extends DBSchema {
  cached_schedule: {
    key: string;
    value: CachedScheduleEntry;
  };
  pending_progress: {
    key: string;
    value: PendingProgressEntry;
  };
}

const DB_NAME = "bijak-ppdk-offline";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<BijakOfflineDB>> | null = null;

// In-memory fallback for environments without IndexedDB (e.g. jsdom unit tests)
const memorySchedules = new Map<string, CachedScheduleEntry>();
const memoryPending = new Map<string, PendingProgressEntry>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== "undefined";
}

function getDb(): Promise<IDBPDatabase<BijakOfflineDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BijakOfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("cached_schedule")) {
          db.createObjectStore("cached_schedule", { keyPath: "studentProfileId" });
        }
        if (!db.objectStoreNames.contains("pending_progress")) {
          db.createObjectStore("pending_progress", { keyPath: "clientRecordId" });
        }
      },
    });
  }
  return dbPromise;
}

export const offlineDb = {
  async putCachedSchedule(entry: CachedScheduleEntry): Promise<void> {
    if (!hasIndexedDb()) {
      memorySchedules.set(entry.studentProfileId, entry);
      return;
    }
    const db = await getDb();
    await db.put("cached_schedule", entry);
  },

  async getCachedSchedule(studentProfileId: string): Promise<CachedScheduleEntry | undefined> {
    if (!hasIndexedDb()) {
      return memorySchedules.get(studentProfileId);
    }
    const db = await getDb();
    return db.get("cached_schedule", studentProfileId);
  },

  async putPendingProgress(entry: PendingProgressEntry): Promise<void> {
    if (!hasIndexedDb()) {
      memoryPending.set(entry.clientRecordId, entry);
      return;
    }
    const db = await getDb();
    await db.put("pending_progress", entry);
  },

  async listPendingProgress(studentProfileId?: string): Promise<PendingProgressEntry[]> {
    const matchesStudent = (entry: PendingProgressEntry) =>
      !studentProfileId ||
      entry.studentProfileId === undefined ||
      entry.studentProfileId === studentProfileId;

    if (!hasIndexedDb()) {
      return [...memoryPending.values()]
        .filter(matchesStudent)
        .sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
    }
    const db = await getDb();
    const entries = await db.getAll("pending_progress");
    return entries.filter(matchesStudent).sort((a, b) => a.queuedAt.localeCompare(b.queuedAt));
  },

  async countPendingProgress(studentProfileId?: string): Promise<number> {
    if (!studentProfileId) {
      if (!hasIndexedDb()) {
        return memoryPending.size;
      }
      const db = await getDb();
      return db.count("pending_progress");
    }
    const entries = await this.listPendingProgress(studentProfileId);
    return entries.length;
  },

  async deletePendingProgress(clientRecordId: string): Promise<void> {
    if (!hasIndexedDb()) {
      memoryPending.delete(clientRecordId);
      return;
    }
    const db = await getDb();
    await db.delete("pending_progress", clientRecordId);
  },

  async clearAll(): Promise<void> {
    if (!hasIndexedDb()) {
      memorySchedules.clear();
      memoryPending.clear();
      return;
    }
    const db = await getDb();
    await Promise.all([db.clear("cached_schedule"), db.clear("pending_progress")]);
  },
};
