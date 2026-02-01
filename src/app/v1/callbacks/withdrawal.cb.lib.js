// @ts-check

import { createLogger } from "../../../helpers/logger.js";

const logger = createLogger("SERVER");

export const initWithdrawalStatusUpdate = async (payload = {}) => {
  logger.info("initWithdrawalStatusUpdate: " + payload);
  return;
};
