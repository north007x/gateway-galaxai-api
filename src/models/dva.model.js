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

/** @typedef {z.infer<typeof DVADocumentSchema>} DVADocument */
export const DVADocumentSchema = VirtualAccountSchema.extend({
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

/** @typedef {import("mongodb").Collection<DVADocument>} DVACollection */
/** @typedef {import("mongodb").Filter<DVADocument>} DVAFilter */
/** @typedef {import("mongodb").FindOptions<DVADocument>} DVAFindOptions */
/** @typedef {import("mongodb").UpdateFilter<DVADocument>} DVAUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} DVAFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<DVADocument | null>} DVAModifyResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {DVACollection} */
const DVA = db.collection("gw_kr_galaxia_dva");

/**
 * Find a single document from the DVA collection.
 * @param {DVAFilter} [query={}]
 * @param {DVAFindOptions} [options={}]
 * @returns {Promise<DVADocument[]>}
 */
export async function findDVA(query = {}, options = {}) {
  return await DVA.find(query, options).toArray();
}

/**
 * Find a single document from the DVA collection.
 * @param {DVAFilter} query - The query to find a document.
 * @param {DVAFindOptions=} options - Optional find options.
 * @returns {Promise<DVADocument | null>} - The found document or null if not found.
 */
export async function findOneDVA(query, options = {}) {
  return await DVA.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {DVAFilter} filter - The filter to find a document.
 * @param {Partial<DVADocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {DVAFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<DVADocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertDVA(filter, update, logs = [], options = {}) {
  logger.trace("upsertDVA filter:", filter);
  logger.trace("upsertDVA update:", update);

  const { corpId, status, legalAcceptedDate, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<DVADocument>} */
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

  const result = await DVA.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {DVAFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<DVADocument | null>} - The found document or null if not found.
 */
export async function findDVAById(id, options = {}) {
  return await DVA.findOne(id, options);
}

/**
 * Transform DVA details to API response format. *
 * @param {object} data - Raw data input
 * @returns {DVA}
 */
export function transformDVA(data) {
  /** @type {Partial<DVA>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {DVA} */ (transformed);
}
