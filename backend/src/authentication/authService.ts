import {
  findStudentByUserId,
  findUserById,
  findUserCredentials,
  type SafeUser,
} from "@bijak-ppdk/database";
import {
  learningPreferencesSchema,
  userDtoSchema,
  type AuthMeResponse,
  type LoginRequest,
  type LoginResponse,
  type UserDTO,
} from "@bijak-ppdk/shared";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { HttpError } from "../httpError.js";
import { recordAudit } from "./auditLogger.js";

const BCRYPT_ROUNDS = 12;
const JWT_ALGORITHM = "HS256";

// Compared when the username does not exist, so both failures take the same time
// and an attacker cannot discover which usernames are real.
const DUMMY_HASH = bcrypt.hashSync("no-such-user", BCRYPT_ROUNDS);

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export function toUserDto(user: SafeUser): UserDTO {
  return userDtoSchema.parse({
    ...user,
    // A former child keeps their records, but is only treated as a student while a CHILD.
    studentProfileId: user.role === "CHILD" ? (user.studentProfile?.id ?? null) : null,
    createdAt: user.createdAt.toISOString(),
  });
}

export async function login(
  { username, password }: LoginRequest,
  ipAddress: string | null,
): Promise<LoginResponse> {
  const user = await findUserCredentials(username);
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordMatches || !user.isActive) {
    await recordAudit({
      actor: user,
      action: "LOGIN_FAILED",
      targetType: "USER",
      targetId: user?.id ?? null,
      metadata: { username },
      ipAddress,
    });
    // One message for every cause, so it does not reveal which part was wrong.
    throw new HttpError(401, "UNAUTHORIZED", "Invalid username or password.");
  }

  await recordAudit({
    actor: user,
    action: "LOGIN_SUCCESS",
    targetType: "USER",
    targetId: user.id,
    ipAddress,
  });
  const token = jwt.sign({ role: user.role, username: user.username }, config.jwtSecret, {
    subject: user.id,
    expiresIn: config.jwtExpiresInSeconds,
    algorithm: JWT_ALGORITHM,
  });
  return { token, user: toUserDto(user) };
}

/**
 * Checks the token, then reloads the user. Reading the role from the database rather
 * than the token means a role change or deactivation takes effect on the next request.
 */
export async function verifyToken(token: string): Promise<UserDTO | null> {
  let userId: string | undefined;
  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: [JWT_ALGORITHM] });
    userId = typeof payload === "string" ? undefined : payload.sub;
  } catch {
    return null;
  }
  if (!userId) return null;
  const user = await findUserById(userId);
  return user?.isActive ? toUserDto(user) : null;
}

export async function getCurrentSession(user: UserDTO): Promise<AuthMeResponse> {
  if (user.role !== "CHILD") return { user };
  const student = await findStudentByUserId(user.id);
  if (!student?.preferences) return { user };
  return { user, preferences: learningPreferencesSchema.parse(student.preferences) };
}
