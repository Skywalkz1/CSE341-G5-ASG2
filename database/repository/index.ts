// Public surface of the database layer. Backend code imports from "@bijak-ppdk/database"
// and never sees the Prisma client itself.
export * from "./activityRepository.js";
export * from "./assignmentRepository.js";
export * from "./auditLogRepository.js";
export * from "./healthRepository.js";
export * from "./noteRepository.js";
export * from "./progressRepository.js";
export * from "./rewardRepository.js";
export * from "./studentRepository.js";
export { withTransaction, type DbClient } from "./transaction.js";
export * from "./userRepository.js";
