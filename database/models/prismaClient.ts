import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@prisma/client";

function createPrismaClient(): PrismaClient {
  // Prefer pooled URL on serverless hosts (e.g., Prisma Postgres) while keeping local DATABASE_URL unchanged.
  const connectionString = process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env first.");
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

/** Single shared connection pool. Only database/repository/ and the seed script may import this. */
export const prismaClient = createPrismaClient();

/** Either the shared client or the client of an open transaction. */
export type DbClient = PrismaClient | Prisma.TransactionClient;
