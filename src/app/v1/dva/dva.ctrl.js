// @ts-check
import { createLogger } from "../../../helpers/logger.js";
import { initDVA } from "./dva.lib.js";
import { findOneMerchant } from "../../../models/merchant.model.js";
import { Errors } from "../../errors/global-error-handler.js";
import { AppError } from "../../errors/app-error.js";

const logger = createLogger("SERVER");

/**
 * @typedef {import('./dva.schema.js').CreateVirtualAccount} CreateVirtualAccount
 */

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const createVirtualAccount = async (req, res, next) => {
  const body = /** @type {CreateVirtualAccount} */ (req.body);

  logger.info("createVirtualAccount received: " + body);

  try {
    const merchant = await findOneMerchant(
      { corpId: body.corpId },
      { projection: { _id: 1, profileId: 1, corpId: 1 } },
    );
    if (!merchant) throw Errors.badRequest("Merchant not found.");

    const va = await initDVA(merchant, body);

    res.status(200).json(va);
  } catch (error) {
    if (error instanceof AppError) {
      logger.error("createVirtualAccount failed: " + error.message);
      return next(error);
    }
    logger.error("createVirtualAccount failed: " + error);
    next(Errors.internal());
  }
};
