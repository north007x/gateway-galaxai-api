// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 *
 * @typedef {object} UserPayload - The structure of the user data within the JWT.
 * @property {string} id - The user's unique ID.
 * @property {string} username - The user's username.
 * @property {string[]} [roles] - Array of roles for authorization.
 */

import jwt from "jsonwebtoken";
import { server } from "../../config/env.js";
import { createLogger } from "../../helpers/logger.js";
import { Errors } from "../errors/global-error-handler.js"; // Import custom errors

const logger = createLogger("api:auth");

/**
 * Middleware to verify a JSON Web Token (JWT) from the 'Authorization' header.
 * Attaches the decoded user payload to `req.user`.
 * @param {Request} req - The Express request object.
 * @param {Response} res - The Express response object.
 * @param {NextFunction} next - The Express next middleware function.
 * @returns {void}
 * @throws {UnauthorizedError} If no token is provided or token is invalid/expired.
 */
export const authenticateToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : undefined;

  if (!token) {
    return next(Errors.unauthorized());
  }

  try {
    const auth = jwt.verify(token, server.secret);
    next();
  } catch (err) {
    logger.error("JWT verification failed: " + err);
    if (err instanceof jwt.TokenExpiredError) {
      return next(Errors.unauthorized());
    }
    if (err instanceof jwt.JsonWebTokenError) {
      return next(Errors.unauthorized());
    }
    return next(Errors.unauthorized());
  }
};
