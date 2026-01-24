// @ts-check
import { ObjectId } from "mongodb";
import db from "../config/db.js";
import { z } from "zod";

import {
  MerchantSubscriptionUpdateCallbackSchema,
  MerchantStatusEnum,
} from "../app/services/callbacks/callbacks.schema.js";
import { MerchantProfileSchama } from "../clients/profile.schema.js";
import createDebugger from "../helpers/debug.js";

const logger = createDebugger("model:merchant");

/** @typedef {z.infer<typeof MerchantDocumentSchema>} MerchantDocument */
export const MerchantDocumentSchema = MerchantProfileSchama.extend({
  _id: z.instanceof(ObjectId).optional(), // optional for inserts
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  status: MerchantStatusEnum.optional().default("INIT"),
  corpId: z.string().optional(),
  logs: z.array(MerchantSubscriptionUpdateCallbackSchema).optional(),
});

/** @typedef {import("mongodb").Collection<MerchantDocument>} MerchantCollection */
/** @typedef {import("mongodb").Filter<MerchantDocument>} MerchantFilter */
/** @typedef {import("mongodb").FindOptions<MerchantDocument>} MerchantFindOptions */
/** @typedef {import("mongodb").UpdateFilter<MerchantDocument>} MerchantUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} MerchantFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<MerchantDocument | null>} MerchantModifyResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {MerchantCollection} */
const Merchant = db.collection("gw_kr_galaxia_merchant");

/**
 * Find a single document from the Merchant collection.
 * @param {MerchantFilter} [query={}]
 * @param {MerchantFindOptions} [options={}]
 * @returns {Promise<MerchantDocument[]>}
 */
export async function findMerchant(query = {}, options = {}) {
  return await Merchant.find(query, options).toArray();
}

/**
 * Find a single document from the Merchant collection.
 * @param {MerchantFilter} query - The query to find a document.
 * @param {MerchantFindOptions=} options - Optional find options.
 * @returns {Promise<MerchantDocument | null>} - The found document or null if not found.
 */
export async function findOneMerchant(query, options = {}) {
  return await Merchant.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {MerchantFilter} filter - The filter to find a document.
 * @param {Partial<MerchantDocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {MerchantFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<MerchantDocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertMerchant(filter, update, logs = [], options = {}) {
  logger.trace("upsertMerchant", filter);
  logger.trace("upsertMerchant update:", update);

  const { status, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<Merchant>} */
  const updateDoc = {
    $set: {
      ...restUpdate,
      ...(status && { status }),
    },
    ...(logs.length > 0 && { $addToSet: { logs: { $each: logs } } }),
    ...(status ? {} : { $setOnInsert: { status: status } }),
    $currentDate: { updatedAt: { $type: "date" } },
  };

  const result = await Merchant.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {MerchantFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<MerchantDocument | null>} - The found document or null if not found.
 */
export async function findMerchantById(id, options = {}) {
  return await Merchant.findOne(id, options);
}

/**
 * Transform Merchant details to API response format. *
 * @param {object} data - Raw data input
 * @returns {Merchant}
 */
export function transformMerchant(data) {
  /** @type {Partial<Merchant>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {Merchant} */ (transformed);
}
