import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";

// `prisma generate` must also work before backend/.env exists, so a missing
// file is not an error here. `prisma migrate` reports a missing DATABASE_URL.
const envPath = resolve(process.cwd(), "../backend/.env");
if (!process.env.DATABASE_URL && existsSync(envPath)) process.loadEnvFile(envPath);

export default defineConfig({
  schema: "models/schema.prisma",
  migrations: { path: "migrations" },
});
