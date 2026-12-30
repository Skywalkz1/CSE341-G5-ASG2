import {
  createUser,
  ensureStudentWorkspace,
  findUserById,
  listAuditLogs,
  listUsers,
  updateUserAccess,
  withTransaction,
} from "@bijak-ppdk/database";
import {
  auditLogEntrySchema,
  type AuditAction,
  type AuditLogEntryDTO,
  type CreateUserRequest,
  type UpdateUserRoleRequest,
  type UserDTO,
} from "@bijak-ppdk/shared";
import { recordAudit } from "../authentication/auditLogger.js";
import { hashPassword, toUserDto } from "../authentication/authService.js";
import { HttpError } from "../httpError.js";

export async function getUserAccounts(): Promise<UserDTO[]> {
  return (await listUsers()).map(toUserDto);
}

/** Creates the account, a child's learning workspace, and the audit entry together. */
export async function createUserAccount(
  request: CreateUserRequest,
  actor: UserDTO,
  ipAddress: string | null,
): Promise<UserDTO> {
  const { password, ...details } = request;
  const passwordHash = await hashPassword(password);

  return withTransaction(async (tx) => {
    const created = await createUser({ ...details, passwordHash }, tx);
    if (!created) {
      throw new HttpError(409, "CONFLICT", `Username '${details.username}' already exists.`);
    }
    if (details.role === "CHILD") await ensureStudentWorkspace(created.id, tx);
    await recordAudit(
      {
        actor,
        action: "USER_CREATED",
        targetType: "USER",
        targetId: created.id,
        metadata: { username: details.username, role: details.role },
        ipAddress,
      },
      tx,
    );
    return loadUser(created.id, tx);
  });
}

export async function updateUserAccount(
  userId: string,
  changes: UpdateUserRoleRequest,
  actor: UserDTO,
  ipAddress: string | null,
): Promise<UserDTO> {
  if (userId === actor.id) {
    // Prevents the only administrator from locking everyone out of the admin panel.
    throw new HttpError(409, "CONFLICT", "You cannot change your own role or account status.");
  }

  return withTransaction(async (tx) => {
    const before = await findUserById(userId, tx);
    if (!before) throw new HttpError(404, "NOT_FOUND", "User not found.");

    await updateUserAccess(userId, changes, tx);
    if (changes.role === "CHILD") await ensureStudentWorkspace(userId, tx);
    const after = await loadUser(userId, tx);
    await recordAudit(
      {
        actor,
        action: "ROLE_UPDATED",
        targetType: "USER",
        targetId: userId,
        metadata: {
          username: before.username,
          previousRole: before.role,
          role: after.role,
          previousIsActive: before.isActive,
          isActive: after.isActive ?? true,
        },
        ipAddress,
      },
      tx,
    );
    return after;
  });
}

export async function getAuditLogs(filter: {
  action?: AuditAction;
  limit: number;
}): Promise<AuditLogEntryDTO[]> {
  const logs = await listAuditLogs(filter);
  return logs.map((log) =>
    auditLogEntrySchema.parse({
      ...log,
      actorUsername: log.actor?.username ?? null,
      metadata: log.metadataJson,
      timestamp: log.timestamp.toISOString(),
    }),
  );
}

async function loadUser(...args: Parameters<typeof findUserById>): Promise<UserDTO> {
  const user = await findUserById(...args);
  if (!user) throw new HttpError(404, "NOT_FOUND", "User not found.");
  return toUserDto(user);
}
