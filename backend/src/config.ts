import { z } from "zod";

const EXAMPLE_JWT_SECRET = "local-development-secret-change-me-before-hosting";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(4000),
    JWT_SECRET: z.string().min(32, "must be at least 32 characters"),
    JWT_EXPIRES_IN_HOURS: z.coerce.number().positive().default(8),
    CORS_ORIGINS: z.string().default("http://localhost:5173,http://localhost:4173"),
  })
  .refine((env) => env.NODE_ENV !== "production" || env.JWT_SECRET !== EXAMPLE_JWT_SECRET, {
    path: ["JWT_SECRET"],
    message: "replace the example secret before running in production",
  });

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
  throw new Error(`Invalid backend/.env settings:\n${problems.join("\n")}`);
}

export const config = {
  port: parsed.data.PORT,
  jwtSecret: parsed.data.JWT_SECRET,
  jwtExpiresInSeconds: Math.round(parsed.data.JWT_EXPIRES_IN_HOURS * 3600),
  corsOrigins: parsed.data.CORS_ORIGINS.split(",").map((origin) => origin.trim()),
};
