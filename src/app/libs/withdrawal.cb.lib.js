// @ts-check

import createDebugger from "../helpers/debug.js";
import { CustomError } from "../app/middleware/errorHandler.js";

const logger = createDebugger("lib:withdrawal");

export const initWithdrawalStatusUpdate = async (payload = {}) => {
  logger.log("💵 initWithdrawalStatusUpdate:", payload);
  return;
};
