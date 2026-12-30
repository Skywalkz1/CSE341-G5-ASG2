import type { AuditAction, Role } from "@bijak-ppdk/shared";
import type { Prisma } from "@prisma/client";
import { prismaClient, type DbClient } from "../models/prismaClient.js";

// AGENTS.md #4: this file may only create and read rows. Never add update or delete.

const actorInclude = {
  actor: { select: { username: true } },
} satisfies Prisma.AuditLogInclude;

export type AuditLogWithActor = Prisma.AuditLogGetPayload<{ include: typeof actorInclude }>;

export interface CreateAuditLogInput {
  actorUserId: string | null;
  actorRole: Role | null;
  action: AuditAction;
  targetType: string;
  targetId: string | null;
  metadata?: Record<string, string | number | boolean | null | string[]>;
  ipAddress?: string | null;
}

export async function createAuditLog(
  input: CreateAuditLogInput,
  db: DbClient = prismaClient,
): Promise<void> {
  const { metadata, ...columns } = input;
  await db.auditLog.create({ data: { ...columns, metadataJson: metadata ?? {} } });
}

export function listAuditLogs(
  filter: { action?: AuditAction; limit: number },
  db: DbClient = prismaClient,
): Promise<AuditLogWithActor[]> {
  return db.auditLog.findMany({
    where: { action: filter.action },
    include: actorInclude,
    orderBy: { timestamp: "desc" },
    take: filter.limit,
  });
}
