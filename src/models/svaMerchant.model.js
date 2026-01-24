// @ts-check
import { ObjectId } from "mongodb";
import db from "../config/db.js";
import { z } from "zod";

import {
  VirtualAccountSchema,
  VirtualAccountStatusEnum,
} from "../clients/va.schema.js";

import createDebugger from "../helpers/debug.js";
import { UpperCaseAlphaNumUnderscore } from "../helpers/typeDef.js";

const logger = createDebugger("model:sva");

/** @typedef {z.infer<typeof MerchantSVADocumentSchema>} MerchantSVADocument */
export const MerchantSVADocumentSchema = VirtualAccountSchema.extend({
  _id: z.instanceof(ObjectId).optional(), // optional for inserts
  createdAt: z.date().optional(),
  updatedAt: z.date().optional(),
  status: VirtualAccountStatusEnum.optional().default("INIT"),
  bankAccountId: z.string(),
  corpId: z.string(),
  legalAcceptedDate: z.date().optional(),
  legalConsentLastUpdatedAt: z.date().optional(),
  virtualAccount: VirtualAccountSchema,
  externalReference: UpperCaseAlphaNumUnderscore,
  senderAccountName: z.string(),
  senderAccountNumber: z.string(),
  senderAddress: z.string(),
  senderBankCode: z.string(),
  senderCountryCode: z.string(),
  senderCurrencyCode: z.string(),
  logs: z.array(VirtualAccountSchema).optional(),
});

/** @typedef {import("mongodb").Collection<MerchantSVADocument>} MerchantSVACollection */
/** @typedef {import("mongodb").Filter<MerchantSVADocument>} MerchantSVAFilter */
/** @typedef {import("mongodb").FindOptions<MerchantSVADocument>} MerchantSVAFindOptions */
/** @typedef {import("mongodb").UpdateFilter<MerchantSVADocument>} MerchantSVAUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} MerchantSVAFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<MerchantSVADocument | null>} MerchantSVAModifyResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {MerchantSVACollection} */
const MerchantSVA = db.collection("gw_kr_galaxia_sva_merchant");

/**
 * Find a single document from the MerchantSVA collection.
 * @param {MerchantSVAFilter} [query={}]
 * @param {MerchantSVAFindOptions} [options={}]
 * @returns {Promise<MerchantSVADocument[]>}
 */
export async function findMerchantSVA(query = {}, options = {}) {
  return await MerchantSVA.find(query, options).toArray();
}

/**
 * Find a single document from the MerchantSVA collection.
 * @param {MerchantSVAFilter} query - The query to find a document.
 * @param {MerchantSVAFindOptions=} options - Optional find options.
 * @returns {Promise<MerchantSVADocument | null>} - The found document or null if not found.
 */
export async function findOneMerchantSVA(query, options = {}) {
  return await MerchantSVA.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {MerchantSVAFilter} filter - The filter to find a document.
 * @param {Partial<MerchantSVADocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {MerchantSVAFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<MerchantSVADocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertMerchantSVA(filter, update, logs = [], options = {}) {
  logger.trace("upsertMerchantSVA filter:", filter);
  logger.trace("upsertMerchantSVA update:", update);

  const { corpId, status, legalAcceptedDate, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<MerchantSVADocument>} */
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
    },
    $setOnInsert: {
      ...(status ? {} : { status: "INIT" }),
      ...(corpId ? { corpId } : { corpId: "UNKNOWN" }),
      createdAt: new Date(),
      legalAcceptedDate,
    },
    $currentDate: { updatedAt: { $type: "date" } },
  };

  const result = await MerchantSVA.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {MerchantSVAFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<MerchantSVADocument | null>} - The found document or null if not found.
 */
export async function findMerchantSVAById(id, options = {}) {
  return await MerchantSVA.findOne(id, options);
}

/**
 * Transform MerchantSVA details to API response format. *
 * @param {object} data - Raw data input
 * @returns {MerchantSVA}
 */
export function transformMerchantSVA(data) {
  /** @type {Partial<MerchantSVA>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {MerchantSVA} */ (transformed);
}
