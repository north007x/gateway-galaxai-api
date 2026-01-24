// @ts-check

import createDebugger from "../helpers/debug.js";
import { CustomError } from "../app/middleware/errorHandler.js";
import { findOneSVA, upsertSVA } from "../models/sva.model.js";
import { logMessage } from "../utils/logs.js";
import { getVirtualAccountAPI } from "../clients/va.service.js";
import { findOneDVA, upsertDVA } from "../models/dva.model.js";
import {
  findOneMerchantSVA,
  upsertMerchantSVA,
} from "../models/svaMerchant.model.js";

const logger = createDebugger("lib:va_callbacks");

/**
 * @typedef {import('../app/services/callbacks/callbacks.schema.js').VirtualAccountStatusUpdateCallback} VirtualAccountStatusUpdateCallback
 * @typedef {import('../app/services/sva/sva.schema.js').PaymentAddress} PaymentAddress
 * @typedef {import('../clients/va.schema.js').VirtualAccount} VirtualAccount
 * @typedef {import('../clients/va.schema.js').VirtualAccountType} VirtualAccountType
 * @typedef {import('../clients/va.service.js').ApiVirtualAccountResponse} ApiVirtualAccountResponse
 * @typedef {import('../models/sva.model.js').SVADocument} SVADocument
 * @typedef {import('../app/services/dva/dva.schema.js').PaymentAddressDVA} PaymentAddressDVA
 * @typedef {import('../models/dva.model.js').DVADocument} DVADocument
 * @typedef {import('../models/svaMerchant.model.js').MerchantSVADocument} MerchantSVADocument
 */

/**
 * @param {VirtualAccountStatusUpdateCallback} payload
 * @returns {Promise<SVADocument | DVADocument | undefined>}
 */
export const initVirtualAccountStatusUpdate = async (payload) => {
  const { notificationId, notificationType, data } = payload;
  const { virtualAccountId } = data;

  const sva = await getVirtualAccountAPI({ virtualAccountId });
  if (!sva)
    throw new CustomError(
      `Virtual account fetch failed: No virtual account found for virtualAccountId - ${virtualAccountId}`
    );

  const updateSva = await svaStatusUpdate(payload, sva);
  if (updateSva) return updateSva;

  const updateDva = await dvaStatusUpdate(payload, sva);
  if (updateDva) return updateDva;

  const updateSvaMerchant = await svaMerchantStatusUpdate(payload, sva);
  if (updateSvaMerchant) return updateSvaMerchant;
};

/**
 * @param {Record<string, any>} existing
 * @param {Record<string, any>} incoming
 * @returns {Record<string, any>}
 */
export const computeChanges = (existing, incoming) =>
  Object.fromEntries(
    Object.entries(incoming).filter(
      ([key, value]) =>
        JSON.stringify(existing?.[key]) !== JSON.stringify(value)
    )
  );

/**
 *
 * @param {object} param
 * @param {VirtualAccountType | ""} param.virtualAccountType
 * @returns {PaymentAddress | PaymentAddressDVA}
 */
export function paymentAddressMapper({ virtualAccountType }) {
  if (virtualAccountType === "KYC_ONE_TIME") return "TEMP_SVA";
  if (virtualAccountType === "KYC_REUSABLE") return "SVA";
  if (virtualAccountType === "ONE_TIME") return "DVA";
  return "SVA";
}

/**
 * @param {Record<string, any>} data
 * @returns {Object}
 */
function transformVirtualAccountCallbackDocs(data) {
  return {
    ...(data.status && { status: data.status }),
    virtualAccount: data,
    ...(data.virtualAccountType && {
      virtualAccountType: data.virtualAccountType,
    }),
    ...(data.virtualAccountNumber && {
      virtualAccountNumber: data.virtualAccountNumber,
    }),
    ...(data.virtualAccountHolderName && {
      virtualAccountHolderName: data.virtualAccountHolderName,
    }),
    ...(data.registrationTimestamp && {
      registrationTimestamp: data.registrationTimestamp,
    }),
    ...(data.expirationTimestamp && {
      expirationTimestamp: data.expirationTimestamp,
    }),
    ...(data.partnerVirtualAccountReference && {
      partnerVirtualAccountReference: data.partnerVirtualAccountReference,
    }),
    ...(data.partnerVirtualAccountReference && {
      externalReference: data.partnerVirtualAccountReference,
    }),
    ...(data.virtualAccountType && {
      paymentAddress: paymentAddressMapper(
        /** @type {VirtualAccount} */ (data)
      ),
    }),
    ...(data.purposeCode && {
      senderPurposeOfRemittance: data.purposeCode,
    }),
  };
}

/**
 * @param {VirtualAccountStatusUpdateCallback} payload
 * @param {ApiVirtualAccountResponse} sva
 * @returns {Promise<SVADocument | undefined>}
 */
async function svaStatusUpdate(payload, sva) {
  const { notificationId, notificationType, data } = payload;
  const { virtualAccountId } = data;

  if (sva.data.virtualAccountType == "KYC_ONE_TIME") {
    logger.trace(`svaStatusUpdate: ${virtualAccountId}`);
    const existingDoc = await findOneSVA(
      { virtualAccountId },
      {
        projection: {
          virtualAccountId: 1,
          status: 1,
          virtualAccount: 1,
        },
      }
    );

    const virtualAccount = { ...data, ...sva.data };

    const updateFields = computeChanges(
      existingDoc?.virtualAccount || {},
      virtualAccount
    );

    const logs = logMessage(notificationType, notificationId, {
      payload,
      virtualAccount: sva,
    });

    const result = Object.keys(updateFields).length
      ? await upsertSVA(
          { virtualAccountId },
          transformVirtualAccountCallbackDocs(updateFields),
          logs
        )
      : existingDoc;

    if (!result)
      throw new CustomError(
        `Virtual Account upsert failed: Unable to insert or update document for virtualAccountId - ${virtualAccountId}`
      );

    return result;
  }
}

/**
 * @param {VirtualAccountStatusUpdateCallback} payload
 * @param {ApiVirtualAccountResponse} sva
 * @returns {Promise<DVADocument | undefined>}
 */
async function dvaStatusUpdate(payload, sva) {
  const { notificationId, notificationType, data } = payload;
  const { virtualAccountId } = data;

  if (sva.data.virtualAccountType == "ONE_TIME") {
    logger.trace(`dvaStatusUpdate: ${virtualAccountId}`);
    const existingDoc = await findOneDVA(
      { virtualAccountId },
      {
        projection: {
          virtualAccountId: 1,
          status: 1,
          virtualAccount: 1,
        },
      }
    );

    const virtualAccount = { ...data, ...sva.data };

    const updateFields = computeChanges(
      existingDoc?.virtualAccount || {},
      virtualAccount
    );

    const logs = logMessage(notificationType, notificationId, {
      payload,
      virtualAccount: sva,
    });

    const result = Object.keys(updateFields).length
      ? await upsertDVA(
          { virtualAccountId },
          transformVirtualAccountCallbackDocs(updateFields),
          logs
        )
      : existingDoc;

    if (!result)
      throw new CustomError(
        `Virtual Account upsert failed: Unable to insert or update document for virtualAccountId - ${virtualAccountId}`
      );

    return result;
  }
}

/**
 * @param {VirtualAccountStatusUpdateCallback} payload
 * @param {ApiVirtualAccountResponse} sva
 * @returns {Promise<MerchantSVADocument | undefined>}
 */
async function svaMerchantStatusUpdate(payload, sva) {
  const { notificationId, notificationType, data } = payload;
  const { virtualAccountId } = data;

  if (sva.data.virtualAccountType == "REUSABLE") {
    logger.trace(`svaMerchantStatusUpdate: ${virtualAccountId}`);
    const existingDoc = await findOneMerchantSVA(
      { virtualAccountId },
      {
        projection: {
          virtualAccountId: 1,
          status: 1,
          virtualAccount: 1,
        },
      }
    );

    const virtualAccount = { ...data, ...sva.data };

    const updateFields = computeChanges(
      existingDoc?.virtualAccount || {},
      virtualAccount
    );

    const logs = logMessage(notificationType, notificationId, {
      payload,
      virtualAccount: sva,
    });

    const result = Object.keys(updateFields).length
      ? await upsertMerchantSVA(
          { virtualAccountId },
          transformVirtualAccountCallbackDocs(updateFields),
          logs
        )
      : existingDoc;

    if (!result)
      throw new CustomError(
        `Virtual Account upsert failed: Unable to insert or update document for virtualAccountId - ${virtualAccountId}`
      );

    return result;
  }
}
