import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const TEST_DATABASE = "bijak_ppdk_test";
const DEFAULT_URL = "postgresql://bijak:bijak_dev_password@localhost:5432/bijak_ppdk";
const MIGRATIONS_DIR = join(process.cwd(), "database/migrations");

/**
 * Rebuilds a separate test database from the real migration files and seed script, and
 * points DATABASE_URL at it. Call this before importing any backend code. The normal
 * database, with its demo data, is never touched.
 */
export async function prepareTestDatabase(): Promise<pg.Client> {
  if (!process.env.DATABASE_URL && existsSync("backend/.env")) process.loadEnvFile("backend/.env");
  const url = new URL(process.env.DATABASE_URL ?? DEFAULT_URL);

  const main = await connect(url.href);
  const found = await main.query("SELECT 1 FROM pg_database WHERE datname = $1", [TEST_DATABASE]);
  if (found.rowCount === 0) await main.query(`CREATE DATABASE ${TEST_DATABASE}`);
  await main.end();

  url.pathname = `/${TEST_DATABASE}`;
  process.env.DATABASE_URL = url.href;
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "integration-test-secret-that-is-long-enough";

  const db = await connect(url.href);
  await db.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  const migrations = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const name of migrations) {
    await db.query(readFileSync(join(MIGRATIONS_DIR, name, "migration.sql"), "utf8"));
  }
  await import("../../../database/migrations/seed");
  return db;
}

async function connect(connectionString: string): Promise<pg.Client> {
  const client = new pg.Client({ connectionString });
  try {
    await client.connect();
  } catch (error) {
    throw new Error(
      "These tests need PostgreSQL. Open Docker Desktop, then run: docker compose up -d",
      { cause: error },
    );
  }
  return client;
}
