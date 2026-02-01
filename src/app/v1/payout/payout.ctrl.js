// @ts-check
import { createLogger } from "../../../helpers/logger.js";

import {
  initPayoutInstruction,
  initGetPayoutInstruction,
} from "./payout.lib.js";
import { findOnePayout, findPayout } from "../../../models/payout.model.js";
import { Errors } from "../../errors/global-error-handler.js";
import { AppError } from "../../errors/app-error.js";

const logger = createLogger("SERVER");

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

  logger.info("submitPayout received: " + body);

  try {
    const payment = await findOnePayout(
      { _id: body._id },
      {
        projection: {
          _id: 1,
        },
      },
    );
    if (!payment) throw Errors.badRequest("Transaction not found.");

    const payout = await initPayoutInstruction(body);
    if (!payout) throw Errors.internal();

    res.status(200).json(payout);
  } catch (error) {
    if (error instanceof AppError) {
      logger.error("submitPayout failed:" + error.message);
      return next(error);
    }
    logger.error("submitPayout failed: " + error);
    next(Errors.internal());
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

  logger.info("syncPayout received: " + body);

  try {
    const payment = await findOnePayout(
      { _id: body._id },
      {
        projection: {
          _id: 1,
        },
      },
    );
    if (!payment) throw Errors.badRequest("Transaction not found.");

    const payout = await initGetPayoutInstruction(body);
    if (!payout) throw Errors.internal();

    res.status(200).json(payout);
  } catch (error) {
    if (error instanceof AppError) {
      logger.error("syncPayout failed: " + error.message);
      return next(error);
    }
    logger.error("syncPayout failed: " + error);
    next(Errors.internal());
  }
};

/**
 * @async
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
export const submitAllPayout = async (req, res, next) => {
  logger.info("submitAllPayout time: " + new Date().toLocaleString);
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
      },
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
  logger.info("syncAllPayout time: " + new Date().toLocaleString);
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
      },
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
