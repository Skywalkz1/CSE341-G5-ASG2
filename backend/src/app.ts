import type { ApiErrorEnvelope } from "@bijak-ppdk/shared";
import cors from "cors";
import express, { type ErrorRequestHandler, type Express, type Response } from "express";
import helmet from "helmet";
import { ZodError } from "zod";
import { apiRouter } from "./api/index.js";
import { config } from "./config.js";
import { HttpError } from "./httpError.js";

/** Builds the app without starting it, so tests can call it directly. */
export function createApp(): Express {
  const app = express();
  app.use(helmet());
  app.use(
    cors({
      origin: config.corsOrigins,
      exposedHeaders: ["Content-Disposition"],
    }),
  );
  app.use(express.json({ limit: "1mb" }));
  app.use("/api/v1", apiRouter);
  app.use((_req, res) => sendError(res, 404, "NOT_FOUND", "Route not found."));
  app.use(errorHandler);
  return app;
}

function sendError(res: Response, status: number, code: string, message: string): void {
  const body: ApiErrorEnvelope = { error: { code, message } };
  res.status(status).json(body);
}

const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
  } else if (error instanceof HttpError) {
    sendError(res, error.status, error.code, error.message);
  } else if (error instanceof ZodError) {
    const details = error.issues.map((i) => [i.path.join("."), i.message].filter(Boolean));
    sendError(res, 400, "VALIDATION_ERROR", details.map((d) => d.join(": ")).join("; "));
  } else if (isBadRequestBody(error)) {
    sendError(res, error.status, "INVALID_BODY", "The request body could not be read.");
  } else {
    // Full details stay in the server log. The client never sees internal errors.
    console.error(error);
    sendError(res, 500, "INTERNAL_ERROR", "Something went wrong. Please try again.");
  }
};

/** Malformed or oversized JSON, as reported by express.json(). */
function isBadRequestBody(error: unknown): error is { status: number } {
  return (
    error instanceof Error &&
    "status" in error &&
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status < 500
  );
}
