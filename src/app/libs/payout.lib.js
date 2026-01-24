// @ts-check
import createDebugger from "../helpers/debug.js";
import {
  CustomError,
  BadRequestError,
} from "../app/middleware/errorHandler.js";
import { createPayoutAPI, getPayoutAPI } from "../clients/payout.service.js";
import { findOnePayout, updateOnePayout } from "../models/payout.model.js";
import { findOneMerchant } from "../models/merchant.model.js";
import { logMessage } from "../utils/logs.js";
import { getBankName } from "./../clients/payout.schema.js";

const logger = createDebugger("lib:payout");

/**
 * @typedef {import('../clients/payout.schema.js').Payout} Payout
 * @typedef {import('../clients/payout.schema.js').PayoutStatus} PayoutStatus
 * @typedef {import('../app/services/payout/payout.schema.js').SubmitPayout} SubmitPayout
 * @typedef {import('../app/middleware/errorHandler.js').ApiClientErrorResponse} ApiClientErrorResponse
 * @typedef {import('../clients/payout.schema.js').CreatePayoutRequest} CreatePayoutRequest
 * @typedef {import('../models/merchant.model.js').MerchantDocument} MerchantDocument
 * @typedef {import('../models/payout.model.js').PayoutDocument} PayoutDocument
 * @typedef {import('../models/payout.model.js').PaymentStatus} PaymentStatus
 * @typedef {import('../models/payout.model.js').BusinessModel} BusinessModel
 */

/**
 * @param {SubmitPayout} payload
 * @returns {Promise<PayoutDocument | null>}
 */
export const initPayoutInstruction = async (payload) => {
  const payment = await findOnePayout({
    _id: payload._id,
    gatewayPartner: "Galaxia",
  });
  if (!payment)
    throw new BadRequestError(`_id: ${payload._id.toString()} - Not allowed`);

  await isReadyToProcess(payment);

  let tData;
  try {
    const merchant = await findOneMerchant(
      { corpId: payment.corpId },
      { projection: { _id: 1, profileId: 1, corpId: 1 } }
    );
    if (!merchant) throw new BadRequestError("Merchant not found.");

    tData = transformPayoutInstruction(payment, merchant);

    const res = await createPayoutAPI(tData);
    const {
      data: { payoutId },
    } = res;

    const logs = logMessage("Create Payout API", payoutId, {
      payload: tData,
      result: res,
    });

    const docs = await updateOnePayout(
      { _id: payment._id },
      transformPayoutSubmitResult(res.data),
      logs,
      {
        projection: {
          _id: 1,
          paymentStatus: 1,
          payoutStatus: 1,
          payoutDate: 1,
          statusReason: 1,
        },
      }
    );

    return docs;
  } catch (error) {
    if (error instanceof CustomError) {
      const logs = logMessage("Create Payout API", payment.externalReference, {
        payload: tData,
        result: error,
      });

      await updateOnePayout(
        { _id: payment._id },
        {
          payoutDate: new Date(),
          // @ts-ignore
          payoutStatus: getSubmitPayoutError(error),
        },
        logs,
        {
          projection: {
            _id: 1,
          },
        }
      );

      throw new CustomError("Payout creation failed.", error.statusCode, error);
    }
    logger.error("Payout creation failed", error);
    throw new CustomError("Payout creation failed.");
  }
};

/**
 * @param {SubmitPayout} payload
 * @returns {Promise<PayoutDocument | null>}
 */
export const initGetPayoutInstruction = async (payload) => {
  const payment = await findOnePayout({
    _id: payload._id,
    paymentStatus: "TRANSFERRING",
    gatewayPartner: "Galaxia",
    payoutConfirmId: { $exists: true },
  });
  if (!payment)
    throw new BadRequestError(`_id: ${payload._id.toString()} - Not allowed`);

  let tData;
  try {
    tData = {
      payoutId: payment.payoutConfirmId,
    };

    const res = await getPayoutAPI(tData);
    const {
      data: { payoutId },
    } = res;

    const logs = logMessage("Get Payout API", payoutId, {
      payload: tData,
      result: res,
    });

    const docs = await updateOnePayout(
      { _id: payment._id },
      transformPayoutSubmitResult(res.data),
      logs,
      {
        projection: {
          _id: 1,
          paymentStatus: 1,
          payoutStatus: 1,
          payoutDate: 1,
          statusReason: 1,
        },
      }
    );

    return docs;
  } catch (error) {
    if (error instanceof CustomError) {
      const logs = logMessage("Get Payout API", payment.externalReference, {
        payload: tData,
        result: error,
      });

      await updateOnePayout(
        { _id: payment._id },
        {
          payoutDate: new Date(),
          // @ts-ignore
          payoutStatus: getSubmitPayoutError(error),
        },
        logs,
        {
          projection: {
            _id: 1,
          },
        }
      );

      throw new CustomError("Payout update failed.", error.statusCode, error);
    }
    logger.error("Payout update failed", error);
    throw new CustomError("Payout update failed.");
  }
};

/**
 * @param {PayoutDocument} data
 * @returns {Promise<void>}
 */
async function isReadyToProcess(data) {
  if (data?.paymentStatus != "APPROVED")
    throw new BadRequestError(
      `_id: ${
        data?._id?.toString() || "N/A"
      }, expected Status: APPROVED, received ${data.paymentStatus}`
    );

  if (data?.payoutConfirmId)
    throw new BadRequestError(
      `_id: ${data?._id?.toString() || "N/A"}, Status: ${
        data?.paymentStatus
      }, ConfirmId: ${data?.payoutConfirmId}`
    );
}

/** @typedef {"COMPANY" | "INDIVIDUAL"} PartyType */

/** @type {Record<BusinessModel, { senderType: PartyType, beneficiaryType: PartyType }>} */
const MODEL_MAP = {
  B2B: { senderType: "COMPANY", beneficiaryType: "COMPANY" },
  B2C: { senderType: "COMPANY", beneficiaryType: "INDIVIDUAL" },
  C2B: { senderType: "INDIVIDUAL", beneficiaryType: "COMPANY" },
  C2C: { senderType: "INDIVIDUAL", beneficiaryType: "INDIVIDUAL" },
};

/**
 * @param {object} param
 * @param {BusinessModel} param.businessModel
 * @returns {{ senderType: PartyType, beneficiaryType: PartyType }}
 */
function businessModelMapper({ businessModel }) {
  const result = MODEL_MAP[businessModel];
  return result;
}

/**
 * @param {PayoutDocument} data
 * @param {MerchantDocument} merchant
 * @returns {CreatePayoutRequest}
 */
function transformPayoutInstruction(data, merchant) {
  const bank = getBankName(data.beneficiaryBankCode);
  if (!bank)
    throw new BadRequestError(
      `${data.beneficiaryBankCode}, Bank code does not support.`
    );

  return {
    payoutPartnerReference: data.externalReference,
    merchantProfileId: merchant?.profileId,
    amount: data.amount,
    currency: data.product.slice(3),
    destinationAccount: data.beneficiaryAccountNumber,
    destinationBankCode: bank,
    memo: data.senderPurposeOfRemittance || data.memo || data.externalReference,
    senderName: data.senderName,
    beneficiaryName: data.beneficiaryName,
    senderNationality:
      data.senderNationalityCountryCode || data.senderCountryCode,
    beneficiaryNationality:
      data.beneficiaryNationalityCountryCode || data.beneficiaryCountryCode,
    senderType: businessModelMapper(data).senderType,
    beneficiaryType: businessModelMapper(data).beneficiaryType,
    purposeCode: "SALES_OF_SERVICES",
  };
}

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
 * @param {Payout} data
 * @returns {{
 *  paymentStatus?: PaymentStatus,
 *  payoutConfirmId: string,
 *  payoutStatus: PayoutStatus,
 *  payoutDate: Date,
 *  settlementDate?: Date,
 *  statusReason?: string
 * }}
 */
function transformPayoutSubmitResult(data) {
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

/**
 * @param {CustomError} error
 * @returns {string}
 */
function getSubmitPayoutError(error) {
  const apiError = /** @type {ApiClientErrorResponse | undefined} */ (
    error?.errors
  );

  if (apiError && apiError.resultCode) {
    logger.warn(apiError.resultCode, apiError.resultMessage);
    return apiError.resultCode;
  }

  return error.message;
}
