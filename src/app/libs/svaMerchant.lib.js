// @ts-check

import { CustomError } from "../app/middleware/errorHandler.js";
import { generateVirtualAccountAPI } from "../clients/va.service.js";
import createDebugger from "../helpers/debug.js";
import {
  findOneMerchantSVA,
  upsertMerchantSVA,
} from "../models/svaMerchant.model.js";
import { logMessage } from "../utils/logs.js";

const logger = createDebugger("lib:svaMerchant");

/**
 * @typedef {import('../app/middleware/errorHandler.js').ApiClientErrorResponse} ApiClientErrorResponse
 * @typedef {import('../app/services/svaMerchant/svaMerchant.schema.js').CreateVirtualAccount} CreateVirtualAccount
 * @typedef {import('../app/services/svaMerchant/svaMerchant.schema.js').PaymentAddressMerchantSVA} PaymentAddressMerchantSVA
 * @typedef {import('../clients/va.schema.js').CreateVirtualAccountRequest} CreateVirtualAccountRequest
 * @typedef {import('../clients/va.schema.js').VirtualAccountType} VirtualAccountType
 * @typedef {import('../clients/va.service.js').ApiVirtualAccountResponse} ApiVirtualAccountResponse
 * @typedef {import('../clients/va.service.js').AlreadyRegisteredResponse} AlreadyRegisteredResponse
 * @typedef {import('../models/merchant.model.js').MerchantDocument} MerchantDocument
 * @typedef {import('../models/sender.model.js').SenderDocument} SenderDocument
 * @typedef {import('../models/svaMerchant.model.js').MerchantSVADocument} MerchantSVADocument
 */

/**
 *
 * @param {MerchantDocument} merchantProfile
 * @param {CreateVirtualAccount} data
 * @returns {Promise<MerchantSVADocument | null>}
 */
export const initMerchantSVA = async (merchantProfile, data) => {
  const { corpId } = data;

  try {
    const requestData = transformToCreateVirtualAccountRequest(
      merchantProfile,
      data
    );
    console.log('requestData :>> ', requestData);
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

    const docs = await upsertMerchantSVA(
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
        const svaMerchant = await findOneMerchantSVA(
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
        if (svaMerchant) return svaMerchant;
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
    senderProfileId: merchantProfile.profileId,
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
 * @param {PaymentAddressMerchantSVA} param.paymentAddress
 * @returns {VirtualAccountType}
 */
function virtualAccountMapper({ paymentAddress }) {
  if (paymentAddress === "SVA") return "REUSABLE";
  return "REUSABLE";
}

/**
 * @param {CreateVirtualAccount} args
 * @param {ApiVirtualAccountResponse} svaMerchant
 * @returns {Object}
 */
function transformVirtualAccountDocs(args, svaMerchant) {
  const { data } = svaMerchant;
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
