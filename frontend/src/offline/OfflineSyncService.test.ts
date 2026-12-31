import type { ChildScheduleResponse, SubmitProgressRequest } from "@bijak-ppdk/shared";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { apiClient } from "../lib/apiClient";
import { offlineSyncService } from "./OfflineSyncService";

const samplePayload: SubmitProgressRequest = {
  clientRecordId: "11111111-1111-4111-8111-111111111111",
  activitySlug: "sound-matching",
  assignmentId: null,
  difficultyLevel: "EASY",
  completionStatus: "COMPLETED",
  score: 100,
  accuracyPct: 100,
  attemptsCount: 3,
  durationMs: 18000,
  feedbackLatencyP95Ms: 12.5,
  attemptedAt: "2026-12-31T03:00:00.000Z",
};

const sampleSchedule: ChildScheduleResponse = {
  studentProfileId: "22222222-2222-4222-8222-222222222222",
  scheduleTitle: "Today's Learning Board",
  totalPoints: 20,
  preferences: {
    audioInstructions: true,
    textToSpeech: true,
    calmMode: false,
    speechRate: 0.9,
  },
  assignments: [
    {
      assignmentId: "33333333-3333-4333-8333-333333333333",
      scheduleOrder: 1,
      difficultyLevel: "EASY",
      isCompleted: false,
      activity: {
        id: "44444444-4444-4444-8444-444444444444",
        slug: "sound-matching",
        title: "Sound Matching",
        activityType: "SOUND_MATCHING",
        defaultPoints: 10,
      },
    },
  ],
};

describe("OfflineSyncService", () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    await offlineSyncService.clearAll();
  });

  it("caches and updates the child schedule locally for offline fallback", async () => {
    await offlineSyncService.cacheSchedule(sampleSchedule);
    const loaded = await offlineSyncService.getCachedSchedule(sampleSchedule.studentProfileId);
    expect(loaded?.scheduleTitle).toBe("Today's Learning Board");

    const updated = await offlineSyncService.markCachedAssignmentCompleted(
      sampleSchedule.studentProfileId,
      sampleSchedule.assignments[0]!.assignmentId,
      10,
    );
    expect(updated?.totalPoints).toBe(30);
    expect(updated?.assignments[0]?.isCompleted).toBe(true);
  });

  it("queues progress locally and clears SYNCED and ALREADY_SYNCED records on synchronise()", async () => {
    await offlineSyncService.saveLocally(samplePayload);
    expect(await offlineSyncService.getPendingCount()).toBe(1);

    const spy = vi.spyOn(apiClient, "offlineSync").mockResolvedValue({
      results: [
        {
          clientRecordId: samplePayload.clientRecordId,
          status: "SYNCED",
          progressRecordId: "55555555-5555-4555-8555-555555555555",
          pointsEarned: 10,
        },
      ],
      summary: {
        syncedCount: 1,
        alreadySyncedCount: 0,
        failedCount: 0,
        newTotalPoints: 30,
      },
    });

    const result = await offlineSyncService.synchronise();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(result?.summary.syncedCount).toBe(1);
    expect(await offlineSyncService.getPendingCount()).toBe(0);
  });

  it("retains pending records and exposes error state when sync fails", async () => {
    await offlineSyncService.saveLocally(samplePayload);
    vi.spyOn(apiClient, "offlineSync").mockRejectedValue(new Error("Network down"));

    const result = await offlineSyncService.synchronise();
    expect(result).toBeNull();
    expect(await offlineSyncService.getPendingCount()).toBe(1);
    expect(offlineSyncService.getState().lastError).toBe("Will retry sync");
  });

  it("isolates queued offline records by studentProfileId on shared tablets", async () => {
    const adamId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const saraId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    const adamPayload: SubmitProgressRequest = {
      ...samplePayload,
      clientRecordId: "11111111-1111-4111-8111-111111111101",
    };
    const saraPayload: SubmitProgressRequest = {
      ...samplePayload,
      clientRecordId: "11111111-1111-4111-8111-111111111102",
    };

    await offlineSyncService.saveLocally(adamPayload, adamId);
    await offlineSyncService.saveLocally(saraPayload, saraId);

    expect(await offlineSyncService.getPendingCount(adamId)).toBe(1);
    expect(await offlineSyncService.getPendingCount(saraId)).toBe(1);

    const spy = vi.spyOn(apiClient, "offlineSync").mockResolvedValue({
      results: [
        {
          clientRecordId: saraPayload.clientRecordId,
          status: "SYNCED",
          progressRecordId: "55555555-5555-4555-8555-555555555502",
          pointsEarned: 10,
        },
      ],
      summary: {
        syncedCount: 1,
        alreadySyncedCount: 0,
        failedCount: 0,
        newTotalPoints: 30,
      },
    });

    await offlineSyncService.synchronise(saraId);
    expect(spy).toHaveBeenCalledWith({ records: [saraPayload] });
    expect(await offlineSyncService.getPendingCount(saraId)).toBe(0);
    expect(await offlineSyncService.getPendingCount(adamId)).toBe(1);
  });

  it("automatically retries transient sync failures with backoff and records lastSyncedAt", async () => {
    vi.useFakeTimers();
    try {
      await offlineSyncService.saveLocally(samplePayload, sampleSchedule.studentProfileId);

      const spy = vi
        .spyOn(apiClient, "offlineSync")
        .mockRejectedValueOnce(new Error("Temporary network blip"))
        .mockResolvedValueOnce({
          results: [
            {
              clientRecordId: samplePayload.clientRecordId,
              status: "SYNCED",
              progressRecordId: "55555555-5555-4555-8555-555555555599",
              pointsEarned: 10,
            },
          ],
          summary: {
            syncedCount: 1,
            alreadySyncedCount: 0,
            failedCount: 0,
            newTotalPoints: 30,
          },
        });

      await offlineSyncService.synchronise(sampleSchedule.studentProfileId);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(offlineSyncService.getState().lastError).toBe("Will retry sync");
      expect(offlineSyncService.getState().lastSyncedAt).toBeNull();

      await vi.advanceTimersByTimeAsync(5_000);
      expect(spy).toHaveBeenCalledTimes(2);
      expect(await offlineSyncService.getPendingCount(sampleSchedule.studentProfileId)).toBe(0);
      expect(offlineSyncService.getState().lastError).toBeNull();
      expect(offlineSyncService.getState().lastSyncedAt).not.toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });
});
