import { createAuditLog, type CreateAuditLogInput, type DbClient } from "@bijak-ppdk/database";
import type { Role } from "@bijak-ppdk/shared";

const TARGET_ID_MAX_LENGTH = 64;

export interface AuditEvent extends Pick<
  CreateAuditLogInput,
  "action" | "targetType" | "targetId" | "metadata" | "ipAddress"
> {
  actor: { id: string; role: Role } | null;
}

/**
 * Appends one audit entry. Pass the transaction when the entry describes a data change,
 * so the change and its record are saved together. Never put passwords or tokens in metadata.
 */
export function recordAudit({ actor, ...event }: AuditEvent, db?: DbClient): Promise<void> {
  return createAuditLog(
    {
      ...event,
      targetId: event.targetId?.slice(0, TARGET_ID_MAX_LENGTH) ?? null,
      actorUserId: actor?.id ?? null,
      actorRole: actor?.role ?? null,
    },
    db,
  );
}
