// @ts-check
import createDebugger from "../helpers/debug.js";
import { CustomError } from "../app/middleware/errorHandler.js";
import { getProfileAPI } from "../clients/profile.service.js";
import { findOneMerchant, upsertMerchant } from "../models/merchant.model.js";
import { logMessage } from "../utils/logs.js";

const logger = createDebugger("lib:merchant_callback");

/**
 * @typedef {import('../app/services/callbacks/callbacks.schema.js').MerchantSubscriptionUpdateCallback} MerchantSubscriptionUpdateCallback
 * @typedef {import('../models/merchant.model.js').MerchantDocument} MerchantDocument
 */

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
 * @param {Array<{ notificationId: string }>} existingLogs
 * @param {Array<{ notificationId: string }>} incomingLogs
 * @returns {Array<{ notificationId: string }>}
 */
export const filterNewLogs = (existingLogs = [], incomingLogs = []) => {
  const existingIds = new Set(existingLogs.map((l) => l.notificationId));
  return incomingLogs.filter((l) => !existingIds.has(l.notificationId));
};

/**
 * @param {MerchantSubscriptionUpdateCallback} payload
 * @returns {Promise<MerchantDocument>}
 */
export const initMerchantProfile = async (payload) => {
  const { notificationId, notificationType, data } = payload;
  const { profileId } = data;

  const profile = await getProfileAPI({ profileId });
  if (!profile)
    throw new CustomError(
      `Merchant profile fetch failed: No profile found for profileId - ${profileId}`
    );

  const existingDoc = await findOneMerchant({ profileId });

  const merchant = { ...data, ...profile.data };

  const updateFields = computeChanges(existingDoc || {}, merchant);

  const logs = logMessage(notificationType, notificationId, {
    payload,
    profile,
  });

  const result = Object.keys(updateFields).length
    ? await upsertMerchant({ profileId }, updateFields, logs)
    : existingDoc;

  if (!result)
    throw new CustomError(
      `Merchant upsert failed: Unable to insert or update document for profileId - ${profileId}`
    );

  return result;
};

/**
 * @param {MerchantSubscriptionUpdateCallback} payload
 * @returns {Promise<MerchantDocument>}
 */
export const initMerchantSubscriptionStatusUpdate = async (payload) => {
  logger.log("👨‍💼 initMerchantSubscriptionStatusUpdate:", payload);

  const docs = await initMerchantProfile(payload);

  return docs;
};
