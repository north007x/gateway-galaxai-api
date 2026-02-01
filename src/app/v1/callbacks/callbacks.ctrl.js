// @ts-check
import { AppError } from "../../errors/app-error.js";
import { Errors } from "../../errors/global-error-handler.js";
import { createLogger } from "../../../helpers/logger.js";
import { sendRes } from "../../middlewares/logic.js";
import { logMaskedPayload } from "../../middlewares/logger.js";
import { initMerchantSubscriptionStatusUpdate } from "./merchant.cb.lib.js";
import { initVirtualAccountStatusUpdate } from "./va.cb.lib.js";
import { initDepositStatusUpdate } from "./deposit.cb.lib.js";
import { initWithdrawalStatusUpdate } from "./withdrawal.cb.lib.js";

const logger = createLogger("SERVER");

/**
 * @typedef {import('./callbacks.schema.js').NotificationType} NotificationType
 * @typedef {import('./callbacks.schema.js').CallbackBody} CallbackBody
 * @typedef {import('./callbacks.schema.js').MerchantSubscriptionUpdateCallback} MerchantSubscriptionUpdateCallback
 * @typedef {import('./callbacks.schema.js').VirtualAccountStatusUpdateCallback} VirtualAccountStatusUpdateCallback
 * @typedef {import('./callbacks.schema.js').DepositStatusUpdateCallback} DepositStatusUpdateCallback
 * @typedef {import('./callbacks.schema.js').WithdrawalStatusUpdateCallback} WithdrawalStatusUpdateCallback
 */

/**
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 * @returns {Promise<void>}
 */
const callbacksController = async (req, res, next) => {
  const body = /** @type {CallbackBody} */ (req.body);
  logMaskedPayload(logger, body, "NOTIFICATION_PAYLOAD");

  try {
    switch (body.notificationType) {
      case "MERCHANT_SUBSCRIPTION_STATUS_UPDATE":
        await initMerchantSubscriptionStatusUpdate(body);
        sendRes(res, 200, {
          profileId: body.data.profileId,
          status: body.data.status,
        });
        return;
      case "VIRTUAL_ACCOUNT_STATUS_UPDATE":
        await initVirtualAccountStatusUpdate(body);
        sendRes(res, 200, {
          virtualAccountNumber: body.data.virtualAccountNumber,
          status: body.data.status,
        });
        return;
      case "DEPOSIT_STATUS_UPDATE":
        await initDepositStatusUpdate(body)
        sendRes(res, 200, {
          depositId: body.data.depositId,
          status: body.data.status,
        });
        return;
      case "WITHDRAWAL_STATUS_UPDATE":
        await initWithdrawalStatusUpdate(body)
        sendRes(res, 200, {
          withdrawalId: body.data.withdrawalId,
          status: body.data.status,
        });
        return;
      case "PAYOUT_UPDATE":
        sendRes(res, 200, {
          payoutId: body.data.payoutId,
          status: body.data.status,
          failureReason: body.data.failureReason,
        });
        return;
      default:
        const payload = /** @type {any} */ (body);
        logger.info(
          `Unknown notificationType: ${payload?.notificationId || "N/A"}`,
        );
        next(
          Errors.badRequest({
            code: "VALIDATION_ERROR",
            notificationId: "Unknown notificationType",
          }),
        );
        return;
    }
  } catch (error) {
    if (error instanceof AppError) {
      logger.error("Callbacks failed: " + error.message);
      return next(error);
    }
    logger.error("Callbacks failed:" + error);
    next(Errors.internal());
    return;
  }
};

export default callbacksController;
