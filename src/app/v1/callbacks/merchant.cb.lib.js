// @ts-check
import { createLogger } from "../../../helpers/logger.js";
import { getProfileAPI } from "../../../clients/profile.service.js";
import {
  findMerchant,
  findOneMerchant,
  upsertMerchant,
} from "../../../models/merchant.model.js";
import { logMessage } from "../../../utils/logs.js";
import { Errors } from "../../errors/global-error-handler.js";

const logger = createLogger("SERVER");

/**
 * @typedef {import('../../../app/v1/callbacks/callbacks.schema.js').MerchantSubscriptionUpdateCallback} MerchantSubscriptionUpdateCallback
 * @typedef {import('../../../models/merchant.model.js').MerchantDocument} MerchantDocument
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
        JSON.stringify(existing?.[key]) !== JSON.stringify(value),
    ),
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
    throw Errors.badRequest({
      code: "INVALID_PROFILE_ID",
      message: `No profile found for profileId: ${profileId}`,
    });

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

  if (!result) throw Errors.internal();

  return result;
};

/**
 * @param {MerchantSubscriptionUpdateCallback} payload
 * @returns {Promise<MerchantDocument>}
 */
export const initMerchantSubscriptionStatusUpdate = async (payload) => {
  logger.info(
    "initMerchantSubscriptionStatusUpdate: " + payload.notificationId,
  );

  const docs = await initMerchantProfile(payload);

  return docs;
};
