// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 *
 */

import { createLogger } from "../../helpers/logger.js";
import { verifyCallbacksSignature } from "../../helpers/signature.js";
import { Errors } from "../errors/global-error-handler.js";

const logger = createLogger("api:signature");

/**
 * Middleware to verify a JSON Web Token (JWT) from the 'Authorization' header.
 * Attaches the decoded user payload to `req.user`.
 * @param {Request} req - The Express request object.
 * @param {Response} res - The Express response object.
 * @param {NextFunction} next - The Express next middleware function.
 * @returns {void}
 * @throws {UnauthorizedError} If no token is provided or token is invalid/expired.
 */
export const verifyPayload = (req, res, next) => {
  const { headers } = req;
  let { body } = req;

  const contentType = headers["content-type"] ?? "";

  if (contentType.includes("text/plain") && typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch (err) {
      logger.error("Invalid JSON.");
      return next(
        Errors.badRequest({
          code: "VALIDATION_ERROR",
          message: "Invalid JSON.",
        }),
      );
    }
  }

  try {
    const valid = verifyCallbacksSignature(body);

    if (!valid) {
      logger.error("Invalid signature.");
      return next(
        Errors.badRequest({
          code: "VALIDATION_ERROR",
          message: "Invalid signature.",
        }),
      );
    }

    req.body = body;
    next();
  } catch (error) {
    if (error instanceof Error) {
      logger.error("Signature verification failed: " + error.message);
      if (error.message == "Invalid input parameters.")
        return next(
          Errors.badRequest({
            code: "VALIDATION_ERROR",
            message: "Invalid input parameters.",
          }),
        );
      return next(error);
    }
    logger.error("Signature verification failed: " + error);
    return next(error);
  }
};
