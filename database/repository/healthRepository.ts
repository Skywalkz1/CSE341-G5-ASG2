import { prismaClient } from "../models/prismaClient.js";

export async function isDatabaseReachable(): Promise<boolean> {
  try {
    await prismaClient.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

export function disconnectDatabase(): Promise<void> {
  return prismaClient.$disconnect();
}
