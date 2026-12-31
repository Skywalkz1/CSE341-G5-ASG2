import type { Role } from "@bijak-ppdk/shared";
import type { Prisma } from "@prisma/client";
import { prismaClient, type DbClient } from "../models/prismaClient.js";

// passwordHash is deliberately absent, so ordinary reads can never leak it.
const safeUserSelect = {
  id: true,
  username: true,
  fullName: true,
  role: true,
  isActive: true,
  createdAt: true,
  studentProfile: { select: { id: true } },
} satisfies Prisma.UserSelect;

export type SafeUser = Prisma.UserGetPayload<{ select: typeof safeUserSelect }>;
export type UserWithPasswordHash = SafeUser & { passwordHash: string };

/** For login only: the one read that includes the password hash. */
export function findUserCredentials(
  username: string,
  db: DbClient = prismaClient,
): Promise<UserWithPasswordHash | null> {
  return db.user.findUnique({
    where: { username },
    select: { ...safeUserSelect, passwordHash: true },
  });
}

export function findUserById(id: string, db: DbClient = prismaClient): Promise<SafeUser | null> {
  return db.user.findUnique({ where: { id }, select: safeUserSelect });
}

export function listUsers(db: DbClient = prismaClient): Promise<SafeUser[]> {
  return db.user.findMany({ select: safeUserSelect, orderBy: { createdAt: "asc" } });
}

export interface CreateUserInput {
  username: string;
  passwordHash: string;
  fullName: string;
  role: Role;
}

/** Returns null when the username is already taken. */
export async function createUser(
  input: CreateUserInput,
  db: DbClient = prismaClient,
): Promise<{ id: string } | null> {
  const created = await db.user.createManyAndReturn({
    data: [input],
    skipDuplicates: true,
    select: { id: true },
  });
  return created[0] ?? null;
}

export function updateUserAccess(
  id: string,
  changes: { role?: Role; isActive?: boolean },
  db: DbClient = prismaClient,
): Promise<{ id: string }> {
  return db.user.update({ where: { id }, data: changes, select: { id: true } });
}
