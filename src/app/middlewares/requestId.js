// @ts-check
import { randomUUID } from "node:crypto";

/**
 * @typedef {import('express').Request & { id?: string }} RequestWithId
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

/**
 * @param {RequestWithId} req
 * @param {Response} res
 * @param {NextFunction} next
 */
export const requestId = (req, res, next) => {
  const headerId = req.headers["x-request-id"];

  const traceId =
    typeof headerId === "string"
      ? headerId
      : randomUUID();

  req.id = traceId;
  res.setHeader("x-request-id", traceId);

  next();
};
