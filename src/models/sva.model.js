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

/** @typedef {z.infer<typeof SVADocumentSchema>} SVADocument */
export const SVADocumentSchema = VirtualAccountSchema.extend({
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

/** @typedef {import("mongodb").Collection<SVADocument>} SVACollection */
/** @typedef {import("mongodb").Filter<SVADocument>} SVAFilter */
/** @typedef {import("mongodb").FindOptions<SVADocument>} SVAFindOptions */
/** @typedef {import("mongodb").UpdateFilter<SVADocument>} SVAUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} SVAFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<SVADocument | null>} SVAModifyResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {SVACollection} */
const SVA = db.collection("gw_kr_galaxia_sva");

/**
 * Find a single document from the SVA collection.
 * @param {SVAFilter} [query={}]
 * @param {SVAFindOptions} [options={}]
 * @returns {Promise<SVADocument[]>}
 */
export async function findSVA(query = {}, options = {}) {
  return await SVA.find(query, options).toArray();
}

/**
 * Find a single document from the SVA collection.
 * @param {SVAFilter} query - The query to find a document.
 * @param {SVAFindOptions=} options - Optional find options.
 * @returns {Promise<SVADocument | null>} - The found document or null if not found.
 */
export async function findOneSVA(query, options = {}) {
  return await SVA.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {SVAFilter} filter - The filter to find a document.
 * @param {Partial<SVADocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {SVAFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<SVADocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertSVA(filter, update, logs = [], options = {}) {
  logger.trace("upsertSVA filter:", filter);
  logger.trace("upsertSVA update:", update);

  const { corpId, status, legalAcceptedDate, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<SVADocument>} */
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

  const result = await SVA.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {SVAFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<SVADocument | null>} - The found document or null if not found.
 */
export async function findSVAById(id, options = {}) {
  return await SVA.findOne(id, options);
}

/**
 * Transform SVA details to API response format. *
 * @param {object} data - Raw data input
 * @returns {SVA}
 */
export function transformSVA(data) {
  /** @type {Partial<SVA>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {SVA} */ (transformed);
}
