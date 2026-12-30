import type { Prisma } from "@prisma/client";
import { prismaClient, type DbClient } from "../models/prismaClient.js";

export type { DbClient };

/** Runs repository calls as one unit: either every change is saved, or none are. */
export function withTransaction<T>(work: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prismaClient.$transaction(work);
}

/** Joins the caller's transaction when there is one, otherwise opens a new one. */
export function joinTransaction<T>(
  db: DbClient,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return "$transaction" in db ? db.$transaction(work) : work(db);
}
