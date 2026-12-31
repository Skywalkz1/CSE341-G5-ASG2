import {
  countCompletedProgress,
  createTeacherNote,
  findStudentById,
  findStudentByUserId,
  listAssignments,
  listProgress,
  listStudents,
  listTeacherNotes,
  updateLearningPreferences,
  withTransaction,
} from "@bijak-ppdk/database";
import {
  childScheduleResponseSchema,
  learningPreferencesSchema,
  teacherNoteSchema,
  teacherStudentSummarySchema,
  type ChildScheduleResponse,
  type LearningPreferencesDTO,
  type PatchPreferencesRequest,
  type TeacherNoteDTO,
  type TeacherStudentSummaryDTO,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { HttpError } from "../httpError.js";

export async function getChildSchedule(userId: string): Promise<ChildScheduleResponse> {
  const student = await findStudentByUserId(userId);
  if (!student || !student.preferences || !student.visualSchedule) {
    throw new HttpError(404, "NOT_FOUND", "Student learning board not found.");
  }

  const assignments = await listAssignments(student.id);

  return childScheduleResponseSchema.parse({
    studentProfileId: student.id,
    scheduleTitle: student.visualSchedule.title,
    totalPoints: student.totalPoints,
    preferences: {
      audioInstructions: student.preferences.audioInstructions,
      textToSpeech: student.preferences.textToSpeech,
      calmMode: student.preferences.calmMode,
      speechRate: student.preferences.speechRate,
    },
    assignments: assignments.map((item) => ({
      assignmentId: item.id,
      scheduleOrder: item.scheduleOrder,
      difficultyLevel: item.difficultyLevel,
      isCompleted: item.isCompleted,
      activity: {
        id: item.activity.id,
        slug: item.activity.slug,
        title: item.activity.title,
        description: item.activity.description,
        activityType: item.activity.activityType,
        defaultPoints: item.activity.defaultPoints,
        isActive: item.activity.isActive,
      },
    })),
  });
}

export async function updateChildPreferences(
  userId: string,
  changes: PatchPreferencesRequest,
): Promise<LearningPreferencesDTO> {
  const student = await findStudentByUserId(userId);
  if (!student) {
    throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
  }

  const updated = await updateLearningPreferences(student.id, changes);
  return learningPreferencesSchema.parse({
    audioInstructions: updated.audioInstructions,
    textToSpeech: updated.textToSpeech,
    calmMode: updated.calmMode,
    speechRate: updated.speechRate,
  });
}

export async function listTeacherStudents(): Promise<TeacherStudentSummaryDTO[]> {
  const students = await listStudents();
  const summaries = await Promise.all(
    students.map(async (student) => {
      const [completedCount, latest] = await Promise.all([
        countCompletedProgress(student.id),
        listProgress({ studentProfileId: student.id }, 1),
      ]);
      const latestRecord = latest[0];
      return teacherStudentSummarySchema.parse({
        studentProfileId: student.id,
        userId: student.user.id,
        username: student.user.username,
        fullName: student.user.fullName,
        totalPoints: student.totalPoints,
        calmMode: student.preferences?.calmMode ?? false,
        latestAccuracyPct: latestRecord ? Number(latestRecord.accuracyPct.toFixed(1)) : null,
        completedCount,
      });
    }),
  );
  return summaries;
}

export async function listNotesForStudent(studentProfileId: string): Promise<TeacherNoteDTO[]> {
  const student = await findStudentById(studentProfileId);
  if (!student || student.user.role !== "CHILD") {
    throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
  }

  const notes = await listTeacherNotes(studentProfileId);
  return notes.map((note) =>
    teacherNoteSchema.parse({
      id: note.id,
      studentProfileId: note.studentProfileId,
      content: note.content,
      teacherName: note.teacher.fullName,
      createdAt: note.createdAt.toISOString(),
    }),
  );
}

export async function addNoteForStudent(
  studentProfileId: string,
  actor: UserDTO,
  content: string,
  ipAddress: string | null,
): Promise<TeacherNoteDTO> {
  return withTransaction(async (tx) => {
    const student = await findStudentById(studentProfileId, tx);
    if (!student || student.user.role !== "CHILD") {
      throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
    }

    const note = await createTeacherNote(
      { studentProfileId, teacherId: actor.id, content },
      tx,
    );

    await recordAudit(
      {
        actor,
        action: "NOTE_CREATED",
        targetType: "TEACHER_NOTE",
        targetId: note.id,
        metadata: { studentProfileId },
        ipAddress,
      },
      tx,
    );

    return teacherNoteSchema.parse({
      id: note.id,
      studentProfileId: note.studentProfileId,
      content: note.content,
      teacherName: note.teacher.fullName,
      createdAt: note.createdAt.toISOString(),
    });
  });
}
