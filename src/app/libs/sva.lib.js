// @ts-check

import { CustomError } from "../app/middleware/errorHandler.js";
import { generateVirtualAccountAPI } from "../clients/va.service.js";
import createDebugger from "../helpers/debug.js";
import { findOneSVA, upsertSVA } from "../models/sva.model.js";
import { logMessage } from "../utils/logs.js";

const logger = createDebugger("lib:sva");

/**
 * @typedef {import('../app/middleware/errorHandler.js').ApiClientErrorResponse} ApiClientErrorResponse
 * @typedef {import('../app/services/sva/sva.schema.js').CreateVirtualAccount} CreateVirtualAccount
 * @typedef {import('../app/services/sva/sva.schema.js').PaymentAddress} PaymentAddress
 * @typedef {import('../clients/va.schema.js').CreateVirtualAccountRequest} CreateVirtualAccountRequest
 * @typedef {import('../clients/va.schema.js').VirtualAccountType} VirtualAccountType
 * @typedef {import('../clients/va.service.js').ApiVirtualAccountResponse} ApiVirtualAccountResponse
 * @typedef {import('../clients/va.service.js').AlreadyRegisteredResponse} AlreadyRegisteredResponse
 * @typedef {import('../models/merchant.model.js').MerchantDocument} MerchantDocument
 * @typedef {import('../models/sender.model.js').SenderDocument} SenderDocument
 * @typedef {import('../models/sva.model.js').SVADocument} SVADocument
 */

/**
 *
 * @param {MerchantDocument} merchantProfile
 * @param {SenderDocument} senderProfile
 * @param {CreateVirtualAccount} data
 * @returns {Promise<SVADocument | null>}
 */
export const initSVA = async (merchantProfile, senderProfile, data) => {
  const { corpId } = data;

  try {
    const requestData = transformToCreateVirtualAccountRequest(
      merchantProfile,
      senderProfile,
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
      senderProfile,
      payload: requestData,
      result: res,
    });

    const docs = await upsertSVA(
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
        const sva = await findOneSVA(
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
        if (sva) return sva;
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
 * @param {SenderDocument} senderProfile
 * @param {CreateVirtualAccount} data
 * @returns {CreateVirtualAccountRequest}
 */
export function transformToCreateVirtualAccountRequest(
  merchantProfile,
  senderProfile,
  data
) {
  if (!merchantProfile) throw new Error("merchantProfile failed");
  if (!senderProfile) throw new Error("senderProfile failed");

  if (!merchantProfile.profileId) throw new Error("senderProfile failed");
  if (!senderProfile.profileId) throw new Error("senderProfile failed");
  if (!senderProfile.bankAccountId) throw new Error("senderProfile failed");

  /** @type {CreateVirtualAccountRequest} */
  const virtualAccount = {
    partnerVirtualAccountReference: data.externalReference,
    subMerchantProfileId: merchantProfile.profileId,
    // bankCode: data.senderBankCode,
    virtualAccountType: virtualAccountMapper(data),
    ...(data.amount && { fixedAmount: data.amount }),
    senderProfileId: senderProfile.profileId,
    // payerProfileId: "",
    beneficiaryProfileId: merchantProfile.profileId,
    purposeCode: data.senderPurposeOfRemittance,
    accountHolderName: data.senderAccountName,
    // goodsName: "",
    // expirationDate: "",
    // expirationTimestamp: "",
    senderBankAccountId: senderProfile.bankAccountId,
    expectedMemo: "",
    // senderFullname: data.senderAccountName,
  };

  return virtualAccount;
}

/**
 *
 * @param {object} param
 * @param {PaymentAddress} param.paymentAddress
 * @returns {VirtualAccountType}
 */
function virtualAccountMapper({ paymentAddress }) {
  if (paymentAddress === "TEMP_SVA") return "KYC_ONE_TIME";
  if (paymentAddress === "SVA") return "KYC_REUSABLE";
  return "KYC_ONE_TIME";
}

/**
 * @param {CreateVirtualAccount} args
 * @param {ApiVirtualAccountResponse} sva
 * @returns {Object}
 */
function transformVirtualAccountDocs(args, sva) {
  const { data } = sva;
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
