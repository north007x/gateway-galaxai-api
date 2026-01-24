// @ts-check

import { CustomError } from "../app/middleware/errorHandler.js";
import { generateVirtualAccountAPI } from "../clients/va.service.js";
import createDebugger from "../helpers/debug.js";
import { findOneDVA, upsertDVA } from "../models/dva.model.js";
import { logMessage } from "../utils/logs.js";

const logger = createDebugger("lib:dva");

/**
 * @typedef {import('../app/middleware/errorHandler.js').ApiClientErrorResponse} ApiClientErrorResponse
 * @typedef {import('../app/services/dva/dva.schema.js').CreateVirtualAccount} CreateVirtualAccount
 * @typedef {import('../app/services/dva/dva.schema.js').PaymentAddressDVA} PaymentAddressDVA
 * @typedef {import('../clients/va.schema.js').CreateVirtualAccountRequest} CreateVirtualAccountRequest
 * @typedef {import('../clients/va.schema.js').VirtualAccountType} VirtualAccountType
 * @typedef {import('../clients/va.service.js').ApiVirtualAccountResponse} ApiVirtualAccountResponse
 * @typedef {import('../clients/va.service.js').AlreadyRegisteredResponse} AlreadyRegisteredResponse
 * @typedef {import('../models/merchant.model.js').MerchantDocument} MerchantDocument
 * @typedef {import('../models/sender.model.js').SenderDocument} SenderDocument
 * @typedef {import('../models/dva.model.js').DVADocument} DVADocument
 */

/**
 *
 * @param {MerchantDocument} merchantProfile
 * @param {CreateVirtualAccount} data
 * @returns {Promise<DVADocument | null>}
 */
export const initDVA = async (merchantProfile, data) => {
  const { corpId } = data;

  try {
    const requestData = transformToCreateVirtualAccountRequest(
      merchantProfile,
      data
    );

    const res = await generateVirtualAccountAPI(requestData);

    const {
      data: { virtualAccountId },
    } = res;

    const logs = logMessage("Create Virtual Account API", virtualAccountId, {
      corpId,
      rawData: data,
      merchantProfile,
      payload: requestData,
      result: res,
    });

    const docs = await upsertDVA(
      { virtualAccountId, corpId },
      transformVirtualAccountDocs(data, res),
      logs,
      {
        projection: {
          _id: 1,
          externalReference: 1,
          senderCurrencyCode: 1,
          status: 1,
          virtualAccountId: 1,
          virtualAccountType: 1,
          virtualAccountNumber: 1,
          virtualAccountHolderName: 1,
          virtualAccountBank: 1,
          virtualAccountBankCode: 1,
          registrationTimestamp: 1,
          expirationTimestamp: 1,
          partnerVirtualAccountReference: 1,
          updatedAt: 1,
          legalConsentTermsAndConditionsEFT: 1,
          legalConsentPersonalInfoUsage: 1,
          legalConsentPrivacyPolicy: 1,
          legalAcceptedDate: 1,
        },
      }
    );

    return docs;
  } catch (error) {
    if (error instanceof CustomError) {
      const hasAssigned = hasAlreadyAssigned(error);

      if (hasAssigned) {
        const { externalReference } = data;
        const dva = await findOneDVA(
          { externalReference, corpId },
          {
            projection: {
              _id: 1,
              externalReference: 1,
              senderCurrencyCode: 1,
              status: 1,
              virtualAccountId: 1,
              virtualAccountType: 1,
              virtualAccountNumber: 1,
              virtualAccountHolderName: 1,
              registrationTimestamp: 1,
              expirationTimestamp: 1,
              partnerVirtualAccountReference: 1,
              updatedAt: 1,
              legalConsentTermsAndConditionsEFT: 1,
              legalConsentPersonalInfoUsage: 1,
              legalConsentPrivacyPolicy: 1,
              legalAcceptedDate: 1,
            },
          }
        );
        if (dva) return dva;
      }

      throw new CustomError(
        "Virtual Account creation failed.",
        error.statusCode,
        error
      );
    }
    logger.error("Virtual Account creation failed", error);
    throw new CustomError("Virtual Account creation failed.");
  }
};

/**
 *
 * @param {MerchantDocument} merchantProfile
 * @param {CreateVirtualAccount} data
 * @returns {CreateVirtualAccountRequest}
 */
export function transformToCreateVirtualAccountRequest(merchantProfile, data) {
  if (!merchantProfile) throw new Error("merchantProfile failed");

  if (!merchantProfile.profileId) throw new Error("senderProfile failed");

  /** @type {CreateVirtualAccountRequest} */
  const virtualAccount = {
    partnerVirtualAccountReference: data.externalReference,
    subMerchantProfileId: merchantProfile.profileId,
    // bankCode: data.senderBankCode,
    virtualAccountType: virtualAccountMapper(data),
    ...(data.amount && { fixedAmount: data.amount }),
    // senderProfileId: senderProfile.profileId,
    // payerProfileId: "",
    beneficiaryProfileId: merchantProfile.profileId,
    purposeCode: data.senderPurposeOfRemittance,
    accountHolderName: data.senderAccountName,
    // goodsName: "",
    // expirationDate: "",
    // expirationTimestamp: "",
    // senderBankAccountId: senderProfile.bankAccountId,
    expectedMemo: "",
    senderFullname: data.senderAccountName,
  };

  return virtualAccount;
}

/**
 *
 * @param {object} param
 * @param {PaymentAddressDVA} param.paymentAddress
 * @returns {VirtualAccountType}
 */
function virtualAccountMapper({ paymentAddress }) {
  if (paymentAddress === "DVA") return "ONE_TIME";
  return "ONE_TIME";
}

/**
 * @param {CreateVirtualAccount} args
 * @param {ApiVirtualAccountResponse} dva
 * @returns {Object}
 */
function transformVirtualAccountDocs(args, dva) {
  const { data } = dva;
  return {
    ...args,
    status: data.status,
    virtualAccount: data,
    virtualAccountType: data.virtualAccountType,
    virtualAccountNumber: data.virtualAccountNumber,
    virtualAccountHolderName: data.virtualAccountHolderName,
    virtualAccountBank: data.bankName,
    virtualAccountBankCode: data.bankCode,
    registrationTimestamp: data.registrationTimestamp,
    expirationTimestamp: data.expirationTimestamp,
    partnerVirtualAccountReference: data.partnerVirtualAccountReference,
    rawData: args,
  };
}

/**
 * @param {CustomError} error
 * @returns {Boolean}
 */
function hasAlreadyAssigned(error) {
  const apiError = /** @type {ApiClientErrorResponse | undefined} */ (
    error.errors
  );

  if (apiError && apiError.resultCode === "VIRTUAL_ACCOUNT_NOT_AVAILABLE") {
    logger.warn(apiError.resultCode, apiError.resultMessage);
    return true;
  }
  return false;
}
