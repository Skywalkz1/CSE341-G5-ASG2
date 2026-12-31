// @vitest-environment node
import type { AuditLogEntryDTO, Role, UserDTO } from "@bijak-ppdk/shared";
import express, { type Express } from "express";
import jwt from "jsonwebtoken";
import type pg from "pg";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prepareTestDatabase } from "./helpers/testDatabase";

const API = "/api/v1";
const ACCOUNTS: Record<Role, { username: string; password: string }> = {
  ADMIN: { username: "admin_ppdk", password: "Admin@PPDK2026" },
  TEACHER: { username: "cikgu_amina", password: "Teacher@PPDK2026" },
  CHILD: { username: "adam_student", password: "Child@PPDK2026" },
};
const SARA_PROFILE_ID = "44444444-4444-4444-9444-444444444441";

let app: Express;
let db: pg.Client;
const tokens = {} as Record<Role, string>;
const users = {} as Record<Role, UserDTO>;

function login(username: string, password: string) {
  return request(app).post(`${API}/auth/login`).send({ username, password });
}

function get(path: string, token?: string) {
  const req = request(app).get(`${API}${path}`);
  return token ? req.set("Authorization", `Bearer ${token}`) : req;
}

function asAdmin(method: "post" | "patch", path: string, body: object) {
  return request(app)
    [method](`${API}${path}`)
    .set("Authorization", `Bearer ${tokens.ADMIN}`)
    .send(body);
}

async function latestAudit(action: string): Promise<AuditLogEntryDTO> {
  const res = await get(`/admin/audit-logs?action=${action}&limit=1`, tokens.ADMIN);
  expect(res.status).toBe(200);
  return res.body.logs[0];
}

beforeAll(async () => {
  db = await prepareTestDatabase();
  const { createApp } = await import("../../backend/src/app");
  app = createApp();
  for (const role of ["ADMIN", "TEACHER", "CHILD"] as const) {
    const res = await login(ACCOUNTS[role].username, ACCOUNTS[role].password);
    expect(res.status).toBe(200);
    tokens[role] = res.body.token;
    users[role] = res.body.user;
  }
}, 60_000);

afterAll(async () => {
  await db?.end();
  if (app) await (await import("@bijak-ppdk/database")).disconnectDatabase();
});

describe("QA-5: authentication", () => {
  it("reports a healthy API and database without signing in", async () => {
    const res = await get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: "ok", database: "connected" });
  });

  it("stores passwords only as bcrypt hashes", async () => {
    const { rows } = await db.query("SELECT password_hash FROM users");
    expect(rows).toHaveLength(4);
    for (const row of rows) expect(row.password_hash).toMatch(/^\$2[aby]\$12\$/);
  });

  it("returns the user and preferences for a signed-in child", async () => {
    const res = await get("/auth/me", tokens.CHILD);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ username: "adam_student", role: "CHILD" });
    expect(res.body.preferences).toEqual({
      audioInstructions: true,
      textToSpeech: true,
      calmMode: false,
      speechRate: 0.9,
    });
  });

  it("gives the same answer for a wrong password and an unknown username", async () => {
    const wrongPassword = await login("adam_student", "not-the-password");
    expect(await latestAudit("LOGIN_FAILED")).toMatchObject({ actorUsername: "adam_student" });

    const unknownUser = await login("nobody_here", "not-the-password");
    expect(await latestAudit("LOGIN_FAILED")).toMatchObject({
      actorUsername: null,
      metadata: { username: "nobody_here" },
    });

    expect(wrongPassword.status).toBe(401);
    expect(unknownUser.status).toBe(401);
    expect(unknownUser.body).toEqual(wrongPassword.body);
  });

  it("rejects forged, expired and unsigned tokens", async () => {
    const claims = { sub: users.ADMIN.id, role: "ADMIN" };
    const badTokens = [
      "not-a-token",
      jwt.sign(claims, "a-different-secret-chosen-by-an-attacker"),
      jwt.sign(claims, process.env.JWT_SECRET!, { expiresIn: -10 }),
      jwt.sign(claims, "", { algorithm: "none" }),
    ];
    for (const token of badTokens) {
      expect((await get("/admin/users", token)).status).toBe(401);
    }
  });

  it("ignores a role claim that does not match the database", async () => {
    const token = jwt.sign({ sub: users.CHILD.id, role: "ADMIN" }, process.env.JWT_SECRET!);
    expect((await get("/admin/users", token)).status).toBe(403);
  });

  it("records sign-in and sign-out", async () => {
    expect((await login("cikgu_amina", ACCOUNTS.TEACHER.password)).status).toBe(200);
    expect(await latestAudit("LOGIN_SUCCESS")).toMatchObject({ actorUsername: "cikgu_amina" });

    const res = await request(app)
      .post(`${API}/auth/logout`)
      .set("Authorization", `Bearer ${tokens.TEACHER}`);
    expect(res.body).toEqual({ ok: true });
    expect(await latestAudit("LOGOUT")).toMatchObject({ actorUsername: "cikgu_amina" });
  });

  it("answers malformed input with 400", async () => {
    expect((await request(app).post(`${API}/auth/login`).send({})).status).toBe(400);
    const brokenJson = await request(app)
      .post(`${API}/auth/login`)
      .set("Content-Type", "application/json")
      .send("{ broken");
    expect(brokenJson.status).toBe(400);
    expect(brokenJson.body.error.code).toBe("INVALID_BODY");
  });
});

describe("QA-5: role-based access matrix", () => {
  const areas: { path: string; allowed: Role[] }[] = [
    { path: "/admin/users", allowed: ["ADMIN"] },
    { path: "/admin/audit-logs", allowed: ["ADMIN"] },
    { path: "/teacher/analytics", allowed: ["TEACHER", "ADMIN"] },
    { path: "/teacher/students", allowed: ["TEACHER", "ADMIN"] },
    { path: "/reports/export", allowed: ["TEACHER", "ADMIN"] },
    { path: "/child/schedule", allowed: ["CHILD"] },
    { path: "/progress", allowed: ["CHILD"] },
    { path: "/offline-sync", allowed: ["CHILD"] },
  ];
  const roles: Role[] = ["CHILD", "TEACHER", "ADMIN"];

  it.each(areas)("401 without a token: $path", async ({ path }) => {
    const res = await get(path);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHORIZED");
  });

  const denied = areas.flatMap(({ path, allowed }) =>
    roles.filter((role) => !allowed.includes(role)).map((role) => ({ path, role })),
  );
  it.each(denied)("403 and ACCESS_DENIED for $role: $path", async ({ path, role }) => {
    const res = await get(path, tokens[role]);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
    expect(await latestAudit("ACCESS_DENIED")).toMatchObject({
      actorUsername: ACCOUNTS[role].username,
      actorRole: role,
      targetType: "ROUTE",
      targetId: `${API}${path}`,
      metadata: { method: "GET" },
    });
  });

  // Other slices may not have added these routes yet, so a 404 or 400 is acceptable here.
  // What matters is that the guard lets the right role through.
  const permitted = areas.flatMap(({ path, allowed }) => allowed.map((role) => ({ path, role })));
  it.each(permitted)("lets $role through: $path", async ({ path, role }) => {
    expect([401, 403]).not.toContain((await get(path, tokens[role])).status);
  });

  it("blocks changes as well as reads", async () => {
    const res = await request(app)
      .post(`${API}/admin/users`)
      .set("Authorization", `Bearer ${tokens.CHILD}`)
      .send({ username: "sneaky", password: "Password123", fullName: "Sneaky", role: "ADMIN" });
    expect(res.status).toBe(403);
    const { rowCount } = await db.query("SELECT 1 FROM users WHERE username = 'sneaky'");
    expect(rowCount).toBe(0);
  });

  it("records a denial even when the path is longer than the target_id column", async () => {
    const path = `/teacher/schedules/${SARA_PROFILE_ID}/reorder`;
    expect((await get(path, tokens.CHILD)).status).toBe(403);
    expect((await latestAudit("ACCESS_DENIED")).metadata.path).toBe(`${API}${path}`);
  });
});

describe("QA-5: child record ownership", () => {
  it("lets a child reach their own records but not another child's", async () => {
    const { enforceChildOwnership, requireAuth } =
      await import("../../backend/src/authentication/rbacMiddleware");
    const probe = express();
    probe.get(
      "/students/:studentProfileId",
      requireAuth(),
      enforceChildOwnership(),
      (_req, res) => {
        res.json({ ok: true });
      },
    );
    const onError: express.ErrorRequestHandler = (error, _req, res, next) => {
      if (res.headersSent) next(error);
      else res.status(error.status ?? 500).end();
    };
    probe.use(onError);
    const visit = (id: string | null, role: Role) =>
      request(probe).get(`/students/${id}`).set("Authorization", `Bearer ${tokens[role]}`);

    expect((await visit(users.CHILD.studentProfileId, "CHILD")).status).toBe(200);
    expect((await visit(SARA_PROFILE_ID, "CHILD")).status).toBe(403);
    expect((await latestAudit("ACCESS_DENIED")).metadata).toMatchObject({ reason: "NOT_OWNER" });
    expect((await visit(SARA_PROFILE_ID, "TEACHER")).status).toBe(200);
  });
});

describe("QA-5: administration", () => {
  const nadia = { username: "nadia_student", password: "Nadia@2026", fullName: "Nadia" };
  let nadiaId: string;

  it("lists users without any password data", async () => {
    const res = await get("/admin/users", tokens.ADMIN);
    expect(res.body.users.length).toBeGreaterThanOrEqual(4);
    expect(res.text).not.toMatch(/password|\$2[aby]\$/i);
  });

  it("creates a child together with their profile, preferences and schedule", async () => {
    const res = await asAdmin("post", "/admin/users", { ...nadia, role: "CHILD" });
    expect(res.status).toBe(201);
    expect(res.text).not.toContain("password");
    nadiaId = res.body.user.id;
    const { rows } = await db.query(
      `SELECT lp.calm_mode, vs.title FROM student_profiles sp
       JOIN learning_preferences lp ON lp.student_profile_id = sp.id
       JOIN visual_schedules vs ON vs.student_profile_id = sp.id
       WHERE sp.user_id = $1`,
      [nadiaId],
    );
    expect(rows).toEqual([{ calm_mode: false, title: "Today's Learning Board" }]);
    const entry = await latestAudit("USER_CREATED");
    expect(entry).toMatchObject({ actorUsername: "admin_ppdk", targetId: nadiaId });
    expect(JSON.stringify(entry)).not.toContain(nadia.password);
  });

  it("rejects duplicate usernames and short passwords", async () => {
    const duplicate = await asAdmin("post", "/admin/users", { ...nadia, role: "CHILD" });
    expect(duplicate.status).toBe(409);
    const weak = { ...nadia, username: "weak_user", password: "short", role: "CHILD" };
    expect((await asAdmin("post", "/admin/users", weak)).status).toBe(400);
  });

  it("applies role changes and deactivation to sessions that are already open", async () => {
    const token = (await login(nadia.username, nadia.password)).body.token;
    expect((await get("/teacher/analytics", token)).status).toBe(403);

    const promoted = await asAdmin("patch", `/admin/users/${nadiaId}/role`, { role: "TEACHER" });
    expect(promoted.body.user).toMatchObject({ role: "TEACHER", studentProfileId: null });
    expect((await get("/teacher/analytics", token)).status).not.toBe(403);
    expect((await latestAudit("ROLE_UPDATED")).metadata).toMatchObject({
      previousRole: "CHILD",
      role: "TEACHER",
    });

    await asAdmin("patch", `/admin/users/${nadiaId}/role`, { isActive: false });
    expect((await get("/auth/me", token)).status).toBe(401);
    expect((await login(nadia.username, nadia.password)).status).toBe(401);
  });

  it("stops an admin from locking themselves out", async () => {
    const path = `/admin/users/${users.ADMIN.id}/role`;
    expect((await asAdmin("patch", path, { role: "CHILD" })).status).toBe(409);
    expect((await asAdmin("patch", path, { isActive: false })).status).toBe(409);
    expect((await get("/admin/users", tokens.ADMIN)).status).toBe(200);
  });

  it("answers 404 for an unknown user and 400 for an invalid id", async () => {
    const unknown = "00000000-0000-4000-8000-000000000000";
    const change = { isActive: false };
    expect((await asAdmin("patch", `/admin/users/${unknown}/role`, change)).status).toBe(404);
    expect((await asAdmin("patch", "/admin/users/123/role", change)).status).toBe(400);
  });
});

describe("QA-5: append-only audit log", () => {
  it("offers no way to change or delete entries through the repository", async () => {
    const auditFunctions = Object.keys(await import("@bijak-ppdk/database")).filter((name) =>
      /audit/i.test(name),
    );
    expect(auditFunctions.sort()).toEqual(["createAuditLog", "listAuditLogs"]);
  });

  it("offers no way to change or delete entries through the API", async () => {
    const { id } = await latestAudit("LOGIN_SUCCESS");
    for (const method of ["put", "patch", "delete"] as const) {
      const res = await request(app)
        [method](`${API}/admin/audit-logs/${id}`)
        .set("Authorization", `Bearer ${tokens.ADMIN}`);
      expect(res.status).toBe(404);
    }
  });
});

describe("QA-5: public child self-registration", () => {
  const aisyah = { fullName: "Aisyah", username: "aisyah_selfreg", password: "Aisyah@2026" };

  it("creates a CHILD account only (ignoring any supplied role), hashes password, and enables login", async () => {
    const res = await request(app)
      .post(`${API}/auth/register`)
      .send({ ...aisyah, role: "ADMIN" });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ username: aisyah.username, role: "CHILD" });
    expect(res.body.user.studentProfileId).toBeTruthy();
    expect(res.text).not.toContain("password");

    const { rows } = await db.query("SELECT role, password_hash FROM users WHERE username = $1", [
      aisyah.username,
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe("CHILD");
    expect(rows[0].password_hash).toMatch(/^\$2[aby]\$12\$/);

    // Self-registered child still cannot access Admin routes.
    expect((await get("/admin/users", res.body.token)).status).toBe(403);

    // Duplicate registration is rejected with 409, and login works with the new credentials.
    const dup = await request(app).post(`${API}/auth/register`).send(aisyah);
    expect(dup.status).toBe(409);

    const signedIn = await login(aisyah.username, aisyah.password);
    expect(signedIn.status).toBe(200);
    expect(signedIn.body.user.username).toBe(aisyah.username);
  });
});
