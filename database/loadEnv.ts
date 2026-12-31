import { existsSync } from "node:fs";
import { resolve } from "node:path";

/**
 * Migration and seed commands run from the database/ workspace, but the only
 * .env file lives in backend/ (AGENTS.md #14). Load it when DATABASE_URL is
 * not already set by the shell.
 */
export function loadBackendEnv(): void {
  if (process.env.DATABASE_URL) return;
  const envPath = resolve(process.cwd(), "../backend/.env");
  if (existsSync(envPath)) process.loadEnvFile(envPath);
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env first.");
  }
}
