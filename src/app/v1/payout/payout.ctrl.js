// @ts-check
import submitDebugger from "../../../helpers/debug.js";
import {
  initPayoutInstruction,
  initGetPayoutInstruction,
} from "../../../libs/payout.lib.js";
import { findOnePayout, findPayout } from "../../../models/payout.model.js";
import { BadRequestError, CustomError } from "../../middleware/errorHandler.js";

const logger = submitDebugger("api:payout");

/**
 * @typedef {import('../payout/payout.schema.js').SubmitPayout} SubmitPayout
 */

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const submitPayout = async (req, res, next) => {
  const body = /** @type {SubmitPayout} */ (req.body);

  logger.log("🔔 submitPayout received:", body);

  try {
    const payment = await findOnePayout(
      { _id: body._id },
      {
        projection: {
          _id: 1,
        },
      }
    );
    if (!payment) throw new BadRequestError("Transaction not found.");

    const payout = await initPayoutInstruction(body);
    if (!payout) throw new CustomError("Payout creation failed.", 500);

    res.status(200).json(payout);
  } catch (error) {
    if (error instanceof CustomError) {
      logger.error("submitPayout failed:", error.message);
      return next(error);
    }
    logger.error("submitPayout failed:", error);
    res.status(500).json({ ok: 0, error: "Internal Server Error" });
  }
};

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const syncPayout = async (req, res, next) => {
  const body = /** @type {SubmitPayout} */ (req.body);

  logger.log("🔔 syncPayout received:", body);

  try {
    const payment = await findOnePayout(
      { _id: body._id },
      {
        projection: {
          _id: 1,
        },
      }
    );
    if (!payment) throw new BadRequestError("Transaction not found.");

    const payout = await initGetPayoutInstruction(body);
    if (!payout) throw new CustomError("Payout update failed.", 500);

    res.status(200).json(payout);
  } catch (error) {
    if (error instanceof CustomError) {
      logger.error("syncPayout failed:", error.message);
      return next(error);
    }
    logger.error("syncPayout failed:", error);
    res.status(500).json({ ok: 0, error: "Internal Server Error" });
  }
};

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const submitAllPayout = async (req, res, next) => {
  logger.log("🔔 submitAllPayout time:", new Date().toLocaleString);
  try {
    const object = await findPayout(
      {
        gatewayPartner: "Galaxia",
        paymentStatus: "APPROVED",
        payoutConfirmId: { $exists: false },
        product: { $regex: "KRW$", $options: "i" },
        $or: [
          {
            $and: [
              { beneficiaryBankCountryCode: { $exists: true, $ne: "" } },
              { beneficiaryBankCountryCode: "KR" },
            ],
          },
          {
            $or: [
              { beneficiaryBankCountryCode: { $exists: false } },
              { beneficiaryBankCountryCode: "" },
            ],
            beneficiaryCountryCode: "KR",
          },
        ],
      },
      {
        projection: {
          _id: 1,
        },
      }
    );

    let total = object?.length;
    let passed = 0;
    let failed = 0;

    logger.info(`submitAllPayoutInstruction total: ${total}`);
    for (const element of object) {
      logger.trace(`submitPayoutInstruction: ${JSON.stringify(element)}`);
      try {
        const { _id } = element;
        if (!_id) continue;

        await initPayoutInstruction({
          _id,
        });
        passed++;
      } catch (e) {
        failed++;
        continue;
      }
    }

    res.status(200).json({
      total,
      passed,
      failed,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const syncAllPayout = async (req, res, next) => {
  logger.log("🔔 syncAllPayout time:", new Date().toLocaleString);
  try {
    const object = await findPayout(
      {
        gatewayPartner: "Galaxia",
        paymentStatus: "TRANSFERRING",
        payoutConfirmId: { $exists: true },
        product: { $regex: "KRW$", $options: "i" },
        $or: [
          {
            $and: [
              { beneficiaryBankCountryCode: { $exists: true, $ne: "" } },
              { beneficiaryBankCountryCode: "KR" },
            ],
          },
          {
            $or: [
              { beneficiaryBankCountryCode: { $exists: false } },
              { beneficiaryBankCountryCode: "" },
            ],
            beneficiaryCountryCode: "KR",
          },
        ],
      },
      {
        projection: {
          _id: 1,
        },
      }
    );

    let total = object?.length;
    let passed = 0;
    let failed = 0;

    logger.info(`syncAllPayoutInstruction total: ${total}`);
    for (const element of object) {
      logger.trace(`syncPayoutInstruction: ${JSON.stringify(element)}`);
      try {
        const { _id } = element;
        if (!_id) continue;

        await initGetPayoutInstruction({
          _id,
        });
        passed++;
      } catch (e) {
        failed++;
        continue;
      }
    }

    res.status(200).json({
      total,
      passed,
      failed,
    });
  } catch (error) {
    next(error);
  }
};
