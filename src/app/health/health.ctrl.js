// @ts-check

import { sendRes } from "../middlewares/logic.js";
import { checkDatabase } from "./health.lib.js";
import db from "../../lib/db.js";
import { Errors } from "../errors/global-error-handler.js";

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 * @typedef {import('express').RequestHandler} RequestHandler
 */

/**
 * @typedef {Request & {
 *   log?: import("pino").Logger
 * }} RequestWithLogger
 */

/**
 * Health check controller
 *
 * @param {RequestWithLogger} req
 * @param {Response} res
 * @param {NextFunction} next
 */
export const healthCheck = async (req, res, next) => {
  const dbOk = await checkDatabase(db);

  const checks = {
    database: dbOk,
  };

  const isHealthy = Object.values(checks).every(Boolean);

  const statusInfo = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    checks: {
      database: dbOk ? "HEALTHY" : "DOWN",
    },
  };

  if (!isHealthy) {
    req.log?.error(statusInfo, "SYSTEM_UNHEALTHY_ALERT");
    next(Errors.serviceUnavailable(statusInfo));
    return;
  }

  sendRes(res, 200, statusInfo, "System Operational");
};
