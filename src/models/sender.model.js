// @ts-check
import { ObjectId } from "mongodb";
import db from "../config/db.js";
import { z } from "zod";

import { MerchantStatusEnum } from "../app/services/callbacks/callbacks.schema.js";
import { MerchantProfileSchama } from "../clients/profile.schema.js";

import createDebugger from "../helpers/debug.js";

const logger = createDebugger("model:sender");

/** @typedef {z.infer<typeof SenderDocumentSchema>} SenderDocument */
export const SenderDocumentSchema = MerchantProfileSchama.extend({
  _id: z.instanceof(ObjectId).optional(), // optional for inserts
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  status: MerchantStatusEnum.optional().default("INIT"),
  bankAccountId: z.string(),
  corpId: z.string(),
  corpIds: z.array(z.string()),
  legalAcceptedDate: z.date().optional(),
  legalConsentLastUpdatedAt: z.date().optional(),
  logs: z.array(MerchantProfileSchama).optional(),
});

/** @typedef {import("mongodb").Collection<SenderDocument>} SenderCollection */
/** @typedef {import("mongodb").Filter<SenderDocument>} SenderFilter */
/** @typedef {import("mongodb").FindOptions<SenderDocument>} SenderFindOptions */
/** @typedef {import("mongodb").UpdateFilter<SenderDocument>} SenderUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} SenderFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<SenderDocument | null>} SenderModifyResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {SenderCollection} */
const Sender = db.collection("gw_kr_galaxia_sender");

/**
 * Find a single document from the Sender collection.
 * @param {SenderFilter} [query={}]
 * @param {SenderFindOptions} [options={}]
 * @returns {Promise<SenderDocument[]>}
 */
export async function findSender(query = {}, options = {}) {
  return await Sender.find(query, options).toArray();
}

/**
 * Find a single document from the Sender collection.
 * @param {SenderFilter} query - The query to find a document.
 * @param {SenderFindOptions=} options - Optional find options.
 * @returns {Promise<SenderDocument | null>} - The found document or null if not found.
 */
export async function findOneSender(query, options = {}) {
  return await Sender.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {SenderFilter} filter - The filter to find a document.
 * @param {Partial<SenderDocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {SenderFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<SenderDocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertSender(filter, update, logs = [], options = {}) {
  logger.trace("upsertSender filter:", filter);
  logger.trace("upsertSender update:", update);

  const { corpId, status, legalAcceptedDate, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<SenderDocument>} */
  const updateDoc = {
    $set: {
      ...restUpdate,
      ...(status && { status }),
      ...(legalAcceptedDate && {
        legalConsentLastUpdatedAt: legalAcceptedDate,
      }),
    },
    $addToSet: {
      logs: { $each: logs },
      ...(corpId
        ? { corpIds: { $each: Array.isArray(corpId) ? corpId : [corpId] } }
        : {}),
    },
    $setOnInsert: {
      ...(status ? {} : { status: "INIT" }),
      createdAt: new Date(),
      legalAcceptedDate,
    },
    $currentDate: { updatedAt: { $type: "date" } },
  };

  const result = await Sender.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {SenderFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<SenderDocument | null>} - The found document or null if not found.
 */
export async function findSenderById(id, options = {}) {
  return await Sender.findOne(id, options);
}

/**
 * Transform Sender details to API response format. *
 * @param {object} data - Raw data input
 * @returns {Sender}
 */
export function transformSender(data) {
  /** @type {Partial<Sender>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {Sender} */ (transformed);
}
