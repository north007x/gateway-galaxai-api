// @ts-check
import { randomUUID } from "node:crypto";

/**
 * @typedef {import("express").Request} Request
 * @typedef {import("express").Response} Response
 * @typedef {import("express").NextFunction} NextFunction
 */

/**
 * Request ID middleware
 *
 * @param {Request} req
 * @param {Response} res
 * @param {NextFunction} next
 */
export const requestId = (req, res, next) => {
  const headerId = req.headers["x-request-id"];

  const traceId =
    typeof headerId === "string" ? headerId : randomUUID();

  /** @type {Request & { id?: string }} */
  const reqWithId = req;

  reqWithId.id = traceId;
  res.setHeader("x-request-id", traceId);

  next();
};
