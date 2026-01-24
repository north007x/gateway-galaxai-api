// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 * @typedef {import('express').RequestHandler} RequestHandler
 * @typedef {import('express').ErrorRequestHandler} ErrorRequestHandler
 */

import { sendRes } from "../middlewares/logic.js";
import { AppError } from "./app-error.js";

/**
 * Global Express error handler
 * @type {ErrorRequestHandler}
 */
export const globalErrorHandler = (err, req, res, next) => {
  const status = err?.status ?? 500;

  const code = err instanceof AppError ? err.code : "INTERNAL_SERVER_ERROR";

  const rawMessage =
    err instanceof Error ? err.message : "System error occurred";

  const message = status >= 500 ? "Service temporary unavailable" : rawMessage;

  const errorPayload =
    err instanceof AppError
      ? (err.error ?? { code, message: rawMessage })
      : { code, message: rawMessage };

  return sendRes(res, status, null, message, errorPayload);
};

/**
 * @type {RequestHandler}
 * @param {Request} req - The Express request object.
 * @param {Response} res - The Express response object.
 * @param {NextFunction} next - The Express next middleware function.
 * @returns {void}
 */
export const handleNotFound = (req, res, next) => {
  next(Errors.notFound(req.method, req.originalUrl));
};

export const Errors = {
  contentType: () =>
    new AppError(
      415,
      "Unsupported Media Type: Content-Type must be application/json",
      "INVALID_CONTENT_TYPE",
    ),

  /**
   * @param {unknown=} errors
   */
  badRequest: (errors) =>
    new AppError(400, "Invalid request payload", "VALIDATION_ERROR", errors),

  unauthorized: () =>
    new AppError(401, "Authentication required", "UNAUTHORIZED"),

  forbidden: () => new AppError(403, "Access denied", "FORBIDDEN"),

  /**
   * @param {string} method
   * @param {string} originalUrl
   */
  notFound: (method, originalUrl) =>
    new AppError(404, "Resource not found", "NOT_FOUND", {
      code: "RESOURCE_NOT_FOUND",
      message: `Route ${method} ${originalUrl} not found`,
    }),

  /**
   * @param {string=} message
   */
  conflict: (message = "Conflict") => new AppError(409, message, "CONFLICT"),

  rateLimited: () => new AppError(429, "Too many requests", "RATE_LIMITED"),

  /**
   * @param {string} service
   * @param {unknown=} error
   */
  upstream: (service, error) =>
    new AppError(502, "Upstream service error", "UPSTREAM_ERROR", {
      service,
      error,
    }),

  internal: () => new AppError(500, "Internal server error", "INTERNAL_ERROR"),

  /**
   * @param {unknown=} error
   */
  serviceUnavailable: (error) =>
    new AppError(503, "Service unavailable", "SERVICE_UNAVAILABLE", error),
  /**
   * @param {string=} service
   */
  timeout: (service) =>
    new AppError(504, "Request timeout", "TIMEOUT", { service }),
};
