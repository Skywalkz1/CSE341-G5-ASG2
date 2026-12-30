import { prismaClient, type DbClient } from "../models/prismaClient.js";

export function listActiveActivities(db: DbClient = prismaClient) {
  return db.learningActivity.findMany({ where: { isActive: true }, orderBy: { createdAt: "asc" } });
}

export function findActivityById(id: string, db: DbClient = prismaClient) {
  return db.learningActivity.findUnique({ where: { id } });
}

export function findActivityBySlug(slug: string, db: DbClient = prismaClient) {
  return db.learningActivity.findUnique({ where: { slug } });
}
