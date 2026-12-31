import { prismaClient, type DbClient } from "../models/prismaClient.js";

const withTeacherName = { teacher: { select: { fullName: true } } };

export function listTeacherNotes(studentProfileId: string, db: DbClient = prismaClient) {
  return db.teacherNote.findMany({
    where: { studentProfileId },
    include: withTeacherName,
    orderBy: { createdAt: "desc" },
  });
}

export function createTeacherNote(
  input: { studentProfileId: string; teacherId: string; content: string },
  db: DbClient = prismaClient,
) {
  return db.teacherNote.create({ data: input, include: withTeacherName });
}
