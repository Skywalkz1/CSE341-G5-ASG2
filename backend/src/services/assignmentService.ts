import {
  createAssignment,
  deleteAssignment,
  findActivityById,
  findStudentById,
  listActiveActivities,
  listAssignments,
  reorderAssignments,
  withTransaction,
} from "@bijak-ppdk/database";
import {
  learningActivitySchema,
  scheduleAssignmentSchema,
  type CreateAssignmentRequest,
  type LearningActivityDTO,
  type ScheduleAssignmentDTO,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { HttpError } from "../httpError.js";

export async function listActivities(): Promise<LearningActivityDTO[]> {
  const activities = await listActiveActivities();
  return activities.map((activity) =>
    learningActivitySchema.parse({
      id: activity.id,
      slug: activity.slug,
      title: activity.title,
      description: activity.description,
      activityType: activity.activityType,
      defaultPoints: activity.defaultPoints,
      isActive: activity.isActive,
    }),
  );
}

function toScheduleAssignmentDto(
  item: Awaited<ReturnType<typeof listAssignments>>[number],
): ScheduleAssignmentDTO {
  return scheduleAssignmentSchema.parse({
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
  });
}

export async function getStudentSchedule(studentProfileId: string): Promise<ScheduleAssignmentDTO[]> {
  const student = await findStudentById(studentProfileId);
  if (!student || student.user.role !== "CHILD") {
    throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
  }

  const assignments = await listAssignments(studentProfileId);
  return assignments.map(toScheduleAssignmentDto);
}

export async function assignActivity(
  actor: UserDTO,
  input: CreateAssignmentRequest,
  ipAddress: string | null,
): Promise<ScheduleAssignmentDTO> {
  return withTransaction(async (tx) => {
    const student = await findStudentById(input.studentProfileId, tx);
    if (!student || student.user.role !== "CHILD" || !student.visualSchedule) {
      throw new HttpError(404, "NOT_FOUND", "Student schedule not found.");
    }

    const activity = await findActivityById(input.activityId, tx);
    if (!activity || !activity.isActive) {
      throw new HttpError(404, "NOT_FOUND", "Learning activity not found.");
    }

    const created = await createAssignment(
      {
        studentProfileId: student.id,
        visualScheduleId: student.visualSchedule.id,
        activityId: activity.id,
        assignedByTeacherId: actor.id,
        difficultyLevel: input.difficultyLevel,
        scheduleOrder: input.scheduleOrder,
      },
      tx,
    );

    await recordAudit(
      {
        actor,
        action: "ACTIVITY_ASSIGNED",
        targetType: "ASSIGNMENT",
        targetId: created.id,
        metadata: {
          studentProfileId: student.id,
          activityId: activity.id,
          difficultyLevel: input.difficultyLevel,
          scheduleOrder: input.scheduleOrder,
        },
        ipAddress,
      },
      tx,
    );

    return toScheduleAssignmentDto(created);
  });
}

export async function reorderStudentSchedule(
  actor: UserDTO,
  studentProfileId: string,
  orderedAssignmentIds: string[],
  ipAddress: string | null,
): Promise<ScheduleAssignmentDTO[]> {
  return withTransaction(async (tx) => {
    const student = await findStudentById(studentProfileId, tx);
    if (!student || student.user.role !== "CHILD") {
      throw new HttpError(404, "NOT_FOUND", "Student profile not found.");
    }

    const updated = await reorderAssignments(studentProfileId, orderedAssignmentIds, tx);
    if (!updated) {
      throw new HttpError(
        400,
        "BAD_REQUEST",
        "orderedAssignmentIds must exactly match the student's current assignments.",
      );
    }

    await recordAudit(
      {
        actor,
        action: "SCHEDULE_REORDERED",
        targetType: "VISUAL_SCHEDULE",
        targetId: student.visualSchedule?.id ?? student.id,
        metadata: { studentProfileId, count: orderedAssignmentIds.length },
        ipAddress,
      },
      tx,
    );

    const assignments = await listAssignments(studentProfileId, tx);
    return assignments.map(toScheduleAssignmentDto);
  });
}

export async function removeAssignment(assignmentId: string): Promise<void> {
  const deleted = await deleteAssignment(assignmentId);
  if (!deleted) {
    throw new HttpError(404, "NOT_FOUND", "Assignment not found.");
  }
}
