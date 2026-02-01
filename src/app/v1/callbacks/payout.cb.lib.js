// @ts-check

import { createLogger } from "../../../helpers/logger.js";
import { Errors } from "../../errors/global-error-handler.js";

import {
  findOnePayout,
  updateOnePayout,
} from "../../../models/payout.model.js";
import { logMessage } from "../../../utils/logs.js";

const logger = createLogger("SERVER");

/**
 * @typedef {import('./callbacks.schema.js').PayoutStatusUpdateCallback} PayoutStatusUpdateCallback
 * @typedef {import('../../../clients/payout.service.js').ApiPayoutResponse} ApiPayoutResponse
 * @typedef {import('../../../clients/payout.schema.js').PayoutStatus} PayoutStatus
 * @typedef {import('../../../clients/payout.schema.js').Payout} Payout
 * @typedef {import('../../../models/payout.model.js').PayoutDocument} PayoutDocument
 * @typedef {import('../../../models/payout.model.js').PaymentStatus} PaymentStatus
 */

/**
 * @param {PayoutStatusUpdateCallback} payload
 * @returns {Promise<PayoutDocument | { status: string }>}
 */
export const initPayoutStatusUpdate = async (payload) => {
  logger.info("initPayoutStatusUpdate: " + payload);

  const {
    notificationType,
    notificationId,
    data: { payoutId },
  } = payload;

  const payment = await findOnePayout({
    payoutConfirmId: payoutId,
    gatewayPartner: "Galaxia",
  });
  if (!payment) throw Errors.badRequest(`payoutId: ${payoutId} - Not found.`);

  if (["SETTLED", "FAILED"].includes(payment.paymentStatus)) {
    logger.warn(
      `_id: ${
        payment?._id?.toString() || "N/A"
      }, expected Payment status: TRANSFERRING, Current status ${
        payment.paymentStatus
      }`,
    );
  }

  const logs = logMessage(notificationType, notificationId, {
    payload,
  });

  const tData = transformPayoutCallbackResult(payload);

  const result = await updateOnePayout({ _id: payment._id }, tData, logs, {
    projection: {
      _id: 1,
      paymentStatus: 1,
      payoutStatus: 1,
      payoutDate: 1,
      statusReason: 1,
    },
  });

  if (!result) throw Errors.internal();

  return result;
};

/** @type {Record<PayoutStatus, PaymentStatus | null>} */
const STATUS_MAP = {
  REGISTERED: "TRANSFERRING",
  REQUIRING_APPROVAL: "TRANSFERRING",
  PROCESSING: "TRANSFERRING",
  COMPLETED: "SETTLED",
  FAILED: "FAILED",
  REQUIRES_REVIEW: null,
};

/**
 * @param {PayoutStatusUpdateCallback} payload
 * @returns {{
 *  paymentStatus?: PaymentStatus,
 *  payoutConfirmId: string,
 *  payoutStatus: PayoutStatus,
 *  payoutDate: Date,
 *  settlementDate?: Date,
 *  statusReason?: string
 * }}
 */
function transformPayoutCallbackResult(payload) {
  const { data } = payload;
  const status = STATUS_MAP[data.status];
  return {
    payoutConfirmId: data.payoutId,
    payoutStatus: data.status,
    payoutDate: new Date(data.updateTimestamp),
    ...(status && { paymentStatus: status }),
    ...(status &&
      ["SETTLED", "FAILED"].includes(status) && { settlementDate: new Date() }),
    ...(status &&
      status === "FAILED" && { statusReason: data.failureReason || status }),
  };
}
