import { hash } from "bcryptjs";
import { loadBackendEnv } from "../loadEnv.js";

loadBackendEnv();
// Imported after the environment is loaded, because the client reads DATABASE_URL on import.
const { prismaClient } = await import("../models/prismaClient.js");

// Same ids as frontend/src/lib/mockApi.ts, so mock and live data line up.
const ADMIN = "11111111-1111-4111-8111-111111111111";
const TEACHER = "22222222-2222-4222-8222-222222222222";
const ADAM = "33333333-3333-4333-8333-333333333333";
const ADAM_PROFILE = "33333333-3333-4333-9333-333333333331";
const SARA = "44444444-4444-4444-8444-444444444444";
const SARA_PROFILE = "44444444-4444-4444-9444-444444444441";

const ACTIVITY = {
  sound: "55555555-5555-4555-8555-555555555501",
  daily: "55555555-5555-4555-8555-555555555502",
  money: "55555555-5555-4555-8555-555555555503",
  emotion: "55555555-5555-4555-8555-555555555504",
  sorting: "55555555-5555-4555-8555-555555555505",
};

const REWARD = {
  star: "66666666-6666-4666-8666-666666666601",
  owl: "66666666-6666-4666-8666-666666666602",
  routine: "66666666-6666-4666-8666-666666666603",
  money: "66666666-6666-4666-8666-666666666604",
  calm: "66666666-6666-4666-8666-666666666605",
};

const skipDuplicates = true;

/** Safe to run repeatedly: existing rows are left exactly as they are. */
async function seed(): Promise<void> {
  const [adminHash, teacherHash, childHash] = await Promise.all([
    hash("Admin@PPDK2026", 12),
    hash("Teacher@PPDK2026", 12),
    hash("Child@PPDK2026", 12),
  ]);

  await prismaClient.$transaction([
    prismaClient.user.createMany({
      skipDuplicates,
      data: [
        {
          id: ADMIN,
          username: "admin_ppdk",
          passwordHash: adminHash,
          fullName: "Admin PPDK USM",
          role: "ADMIN",
          createdAt: "2026-12-01T08:00:00.000Z",
        },
        {
          id: TEACHER,
          username: "cikgu_amina",
          passwordHash: teacherHash,
          fullName: "Cikgu Amina",
          role: "TEACHER",
          createdAt: "2026-12-01T08:05:00.000Z",
        },
        {
          id: ADAM,
          username: "adam_student",
          passwordHash: childHash,
          fullName: "Adam",
          role: "CHILD",
          createdAt: "2026-12-01T08:10:00.000Z",
        },
        {
          id: SARA,
          username: "sara_student",
          passwordHash: childHash,
          fullName: "Sara",
          role: "CHILD",
          createdAt: "2026-12-01T08:15:00.000Z",
        },
      ],
    }),

    prismaClient.studentProfile.createMany({
      skipDuplicates,
      data: [
        {
          id: ADAM_PROFILE,
          userId: ADAM,
          totalPoints: 40,
          supportSummary: "Enjoys animal sounds. Benefits from replaying audio prompts.",
        },
        {
          id: SARA_PROFILE,
          userId: SARA,
          totalPoints: 50,
          supportSummary: "Prefers Calm Mode and a slower speech rate.",
        },
      ],
    }),

    prismaClient.learningPreferences.createMany({
      skipDuplicates,
      data: [
        { studentProfileId: ADAM_PROFILE },
        { studentProfileId: SARA_PROFILE, calmMode: true, speechRate: 0.7 },
      ],
    }),

    prismaClient.visualSchedule.createMany({
      skipDuplicates,
      // The schedule reuses the profile id, so assignments below can refer to it.
      data: [
        { id: ADAM_PROFILE, studentProfileId: ADAM_PROFILE },
        { id: SARA_PROFILE, studentProfileId: SARA_PROFILE },
      ],
    }),

    prismaClient.learningActivity.createMany({
      skipDuplicates,
      data: [
        {
          id: ACTIVITY.sound,
          slug: "sound-matching",
          title: "Sound Matching",
          description: "Listen to friendly animal and musical sounds and tap the picture.",
          activityType: "SOUND_MATCHING",
          createdAt: "2026-12-01T08:00:01.000Z",
        },
        {
          id: ACTIVITY.daily,
          slug: "daily-living",
          title: "Daily Living Routines",
          description: "Put everyday steps like brushing teeth and washing hands in order.",
          activityType: "DAILY_LIVING",
          createdAt: "2026-12-01T08:00:02.000Z",
        },
        {
          id: ACTIVITY.money,
          slug: "money-shopping",
          title: "Money & Shopping",
          description: "Count Malaysian Ringgit coins and notes to match the basket total.",
          activityType: "MONEY_SHOPPING",
          createdAt: "2026-12-01T08:00:03.000Z",
        },
        {
          id: ACTIVITY.emotion,
          slug: "emotion-matching",
          title: "Face-to-Emotion Matching",
          description: "Match clear friendly expressions with feeling words.",
          activityType: "EMOTION_MATCHING",
          createdAt: "2026-12-01T08:00:04.000Z",
        },
        {
          id: ACTIVITY.sorting,
          slug: "colour-shape-sorting",
          title: "Colour & Shape Sorting",
          description: "Sort everyday items into colour and shape bins.",
          activityType: "COLOUR_SHAPE_SORTING",
          createdAt: "2026-12-01T08:00:05.000Z",
        },
      ],
    }),

    prismaClient.reward.createMany({
      skipDuplicates,
      data: [
        {
          id: REWARD.star,
          code: "gold_star",
          title: "Gold Star",
          rewardType: "STAR",
          pointValue: 10,
          iconKey: "star",
        },
        {
          id: REWARD.owl,
          code: "listening_owl_sticker",
          title: "Listening Owl Sticker",
          rewardType: "STICKER",
          pointValue: 15,
          iconKey: "owl-sticker",
        },
        {
          id: REWARD.routine,
          code: "routine_helper_badge",
          title: "Routine Helper Badge",
          rewardType: "BADGE",
          pointValue: 20,
          iconKey: "routine-badge",
        },
        {
          id: REWARD.money,
          code: "money_smart_sticker",
          title: "Money Smart Sticker",
          rewardType: "STICKER",
          pointValue: 15,
          iconKey: "money-sticker",
        },
        {
          id: REWARD.calm,
          code: "calm_explorer_badge",
          title: "Calm Explorer Badge",
          rewardType: "BADGE",
          pointValue: 25,
          iconKey: "calm-badge",
        },
      ],
    }),

    prismaClient.activityAssignment.createMany({
      skipDuplicates,
      data: [
        assignment("01", ADAM_PROFILE, ACTIVITY.sound, 1),
        assignment("02", ADAM_PROFILE, ACTIVITY.daily, 2),
        assignment("03", ADAM_PROFILE, ACTIVITY.money, 3),
        assignment("04", SARA_PROFILE, ACTIVITY.emotion, 1),
        { ...assignment("05", SARA_PROFILE, ACTIVITY.sound, 2), difficultyLevel: "MEDIUM" },
        assignment("06", SARA_PROFILE, ACTIVITY.sorting, 3),
      ],
    }),

    prismaClient.progressRecord.createMany({
      skipDuplicates,
      data: [
        {
          ...progress("01", ADAM_PROFILE, ACTIVITY.sound, "2026-12-07T02:25:00.000Z"),
          score: 100,
          accuracyPct: 92,
          attemptsCount: 3,
          durationMs: 41000,
          feedbackLatencyP95Ms: 16.4,
        },
        {
          ...progress("02", SARA_PROFILE, ACTIVITY.emotion, "2026-12-07T01:40:00.000Z"),
          score: 95,
          accuracyPct: 95,
          attemptsCount: 2,
          durationMs: 36000,
          feedbackLatencyP95Ms: 14.1,
        },
        {
          ...progress("03", ADAM_PROFILE, ACTIVITY.daily, "2026-12-06T09:05:00.000Z"),
          score: 90,
          accuracyPct: 86,
          attemptsCount: 4,
          durationMs: 52000,
          feedbackLatencyP95Ms: 18.2,
        },
        {
          ...progress("04", SARA_PROFILE, ACTIVITY.money, "2026-12-06T03:20:00.000Z"),
          difficultyLevel: "MEDIUM",
          score: 88,
          accuracyPct: 84,
          attemptsCount: 5,
          durationMs: 64000,
          feedbackLatencyP95Ms: 19.6,
        },
      ],
    }),

    prismaClient.rewardAward.createMany({
      skipDuplicates,
      data: [
        award("01", ADAM_PROFILE, REWARD.star, 25, "2026-12-07T02:30:00.000Z"),
        award("02", ADAM_PROFILE, REWARD.owl, 15, "2026-12-07T03:00:00.000Z"),
        award("03", SARA_PROFILE, REWARD.calm, 25, "2026-12-07T01:45:00.000Z"),
        award("04", SARA_PROFILE, REWARD.routine, 25, "2026-12-07T02:10:00.000Z"),
      ],
    }),

    prismaClient.teacherNote.createMany({
      skipDuplicates,
      data: [
        {
          id: "99999999-9999-4999-8999-999999999901",
          studentProfileId: ADAM_PROFILE,
          teacherId: TEACHER,
          content: "Adam responded cheerfully to animal sounds and used 'Hear It Again' twice.",
          createdAt: "2026-12-07T03:15:00.000Z",
        },
        {
          id: "99999999-9999-4999-8999-999999999902",
          studentProfileId: SARA_PROFILE,
          teacherId: TEACHER,
          content: "Sara prefers Calm Mode with slower speech rate (0.7x) for steady focus.",
          createdAt: "2026-12-07T02:20:00.000Z",
        },
        {
          id: "99999999-9999-4999-8999-999999999903",
          studentProfileId: ADAM_PROFILE,
          teacherId: TEACHER,
          content: "Completed morning brushing teeth routine steps with one gentle hint on Step 2.",
          createdAt: "2026-12-06T09:10:00.000Z",
        },
      ],
    }),
  ]);
}

function assignment(
  suffix: string,
  studentProfileId: string,
  activityId: string,
  scheduleOrder: number,
) {
  return {
    id: `77777777-7777-4777-8777-7777777777${suffix}`,
    visualScheduleId: studentProfileId,
    studentProfileId,
    activityId,
    assignedByTeacherId: TEACHER,
    scheduleOrder,
  };
}

function progress(
  suffix: string,
  studentProfileId: string,
  activityId: string,
  attemptedAt: string,
) {
  return {
    id: `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa${suffix}`,
    clientRecordId: `aaaaaaaa-aaaa-4aaa-9aaa-aaaaaaaaaa${suffix}`,
    studentProfileId,
    activityId,
    difficultyLevel: "EASY" as const,
    completionStatus: "COMPLETED" as const,
    attemptedAt,
    syncedAt: attemptedAt,
  };
}

function award(
  suffix: string,
  studentProfileId: string,
  rewardId: string,
  pointsEarned: number,
  awardedAt: string,
) {
  return {
    id: `88888888-8888-4888-8888-8888888888${suffix}`,
    studentProfileId,
    rewardId,
    pointsEarned,
    awardedByTeacherId: TEACHER,
    awardedAt,
  };
}

try {
  await seed();
  console.log("Seed complete: 4 users, 5 activities, 5 rewards, schedules, progress and notes.");
} finally {
  await prismaClient.$disconnect();
}
