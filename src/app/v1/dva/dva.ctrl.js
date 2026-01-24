// @ts-check
import { createLogger } from "../../../helpers/logger.js";
import { initDVA } from "../../libs/dva.lib.js";
import { findOneMerchant } from "../../../models/merchant.model.js";
import { BadRequestError, CustomError } from "../../middleware/errorHandler.js";

const logger = createLogger("GATEWAY");

/**
 * @typedef {import('../dva/dva.schema.js').CreateVirtualAccount} CreateVirtualAccount
 */

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const createVirtualAccount = async (req, res, next) => {
  const body = /** @type {CreateVirtualAccount} */ (req.body);

  logger.log("🔔 createVirtualAccount received:", body);

  try {
    const merchant = await findOneMerchant(
      { corpId: body.corpId },
      { projection: { _id: 1, profileId: 1, corpId: 1 } }
    );
    if (!merchant) throw new BadRequestError("Merchant not found.");


    const sva = await initDVA(merchant, body);

    res.status(200).json(sva);
  } catch (error) {
    if (error instanceof CustomError) {
      logger.error("createVirtualAccount failed:", error.message);
      return next(error);
    }
    logger.error("createVirtualAccount failed:", error);
    res.status(500).json({ ok: 0, error: "Internal Server Error" });
  }
};
