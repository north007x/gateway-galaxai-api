// @ts-check
import { createLogger } from "../../../helpers/logger.js";
import { Errors } from "../../errors/global-error-handler.js";
import { logMessage } from "../../../utils/logs.js";
import { getVirtualAccountAPI } from "../../../clients/va.service.js";
import { findOneDVA, upsertDVA } from "../../../models/dva.model.js";

const logger = createLogger("SERVER");

/**
 * @typedef {import('./callbacks.schema.js').VirtualAccountStatusUpdateCallback} VirtualAccountStatusUpdateCallback
 * @typedef {import('../../../clients/va.schema.js').VirtualAccount} VirtualAccount
 * @typedef {import('../../../clients/va.schema.js').VirtualAccountType} VirtualAccountType
 * @typedef {import('../../../clients/va.service.js').ApiVirtualAccountResponse} ApiVirtualAccountResponse
 * @typedef {import('../dva/dva.schema.js').PaymentAddressDVA} PaymentAddressDVA
 * @typedef {import('../../../models/dva.model.js').DVADocument} DVADocument
 */

/**
 * @param {VirtualAccountStatusUpdateCallback} payload
 * @returns {Promise<DVADocument | undefined>}
 */
export const initVirtualAccountStatusUpdate = async (payload) => {
  const { notificationId, notificationType, data } = payload;
  const { virtualAccountId } = data;

  const sva = await getVirtualAccountAPI({ virtualAccountId });
  if (!sva)
    throw Errors.badRequest({
      code: "INVALID_VA_ID",
      message: `No profile found for virtualAccountId: ${virtualAccountId}`,
    });

  const updateDva = await dvaStatusUpdate(payload, sva);
  if (updateDva) return updateDva;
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
        JSON.stringify(existing?.[key]) !== JSON.stringify(value),
    ),
  );

/**
 *
 * @param {object} param
 * @param {VirtualAccountType | ""} param.virtualAccountType
 * @returns {PaymentAddressDVA}
 */
export function paymentAddressMapper({ virtualAccountType }) {
  if (virtualAccountType === "ONE_TIME") return "DVA";
  return "DVA";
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
        /** @type {VirtualAccount} */ (data),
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
      },
    );

    const virtualAccount = { ...data, ...sva.data };

    const updateFields = computeChanges(
      existingDoc?.virtualAccount || {},
      virtualAccount,
    );

    const logs = logMessage(notificationType, notificationId, {
      payload,
      virtualAccount: sva,
    });

    const result = Object.keys(updateFields).length
      ? await upsertDVA(
          { virtualAccountId },
          transformVirtualAccountCallbackDocs(updateFields),
          logs,
        )
      : existingDoc;

    if (!result) if (!result) throw Errors.internal();

    return result;
  }
}
