// @ts-check
import { ObjectId } from "mongodb";
import db from "../config/db.js";
import { z } from "zod";

import createDebugger from "../helpers/debug.js";
import { PaymentAddressEnum } from "../app/services/sva/sva.schema.js";
import { DepositStatusEnum } from "../clients/deposit.schema.js";
import { PaymentAddressDVA } from "../app/services/dva/dva.schema.js";

const logger = createDebugger("model:collections");

/** @typedef {z.infer<typeof CollectionsDocumentSchema>} CollectionsDocument */
export const CollectionsDocumentSchema = z.object({
  _id: z.instanceof(ObjectId).optional(), // optional for inserts
  payerName: z.string(),
  billPaymentRef1: z.string(),
  billPaymentRef2: z.string(),
  virtualAccountNo: z.string(),
  amount: z.string().default("0.00"),
  currencyIsoCode: z.literal("KRW"),
  countryCode: z.literal("KR"),
  gatewayRefId: z.string(),
  payerAccountNumber: z.string(),
  payerBankAccount: z.string().nullable().optional(),
  corpID: z.string().default("UNKNOWN"),
  collector: z.literal("Galaxia"),
  paymentType: z.literal("payin"),
  payinMethod: z.literal("SVA"),
  paymentStatus: z.enum(["PENDING", "COLLECTED"]),
  senderName: z.string(),
  gatewayPartner: z.literal("Galaxia"),
  gatewayMethod: z.literal("SVA"),
  gatewayType: z.literal("BANK_TRANSFER"),
  createdTimestamp: z.date().optional(),
  updatedTimestamp: z.date().optional(),
  paymentAddress: z.union([PaymentAddressEnum, PaymentAddressDVA]),
  transactionType: z.literal("BANK_TRANSFER"),
  reportStatus: z.literal("NOT_REQUIRED"),
  payerNote: z.string().optional(),
  rawData: z.object({
    va: z.any(),
    callback: z.any(),
    deposit: z.any(),
  }),
  virtualAccountHolderName: z.string().nullable().optional(),
  legalAcceptedDate: z.date().optional(),
  availabledDate: z.date().optional(),
  depositStatus: DepositStatusEnum,
  payinNotificationQueue: z.boolean().optional(),
});

/** @typedef {import("mongodb").Collection<CollectionsDocument>} CollectionsCollection */
/** @typedef {import("mongodb").Filter<CollectionsDocument>} CollectionsFilter */
/** @typedef {import("mongodb").FindOptions<CollectionsDocument>} CollectionsFindOptions */
/** @typedef {import("mongodb").UpdateFilter<CollectionsDocument>} CollectionsUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} CollectionsFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<CollectionsDocument | null>} CollectionsModifyResult */
/** @typedef {import("mongodb").UpdateResult<CollectionsDocument>} CollectionsUpdateResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {CollectionsCollection} */
const Collections = db.collection("ds_corp_payment");

/**
 * Find a single document from the Collections collection.
 * @param {CollectionsFilter} [query={}]
 * @param {CollectionsFindOptions} [options={}]
 * @returns {Promise<CollectionsDocument[]>}
 */
export async function findCollections(query = {}, options = {}) {
  return await Collections.find(query, options).toArray();
}

/**
 * Find a single document from the Collections collection.
 * @param {CollectionsFilter} query - The query to find a document.
 * @param {CollectionsFindOptions=} options - Optional find options.
 * @returns {Promise<CollectionsDocument | null>} - The found document or null if not found.
 */
export async function findOneCollections(query, options = {}) {
  return await Collections.findOne(query, options);
}

/**
 * Upsert a customer document.
 * @param {CollectionsFilter} filter - The filter to find a document.
 * @param {Partial<CollectionsDocument>} update - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {CollectionsFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<CollectionsDocument | null>} - the updated document only
 * @throws {Error}
 */
export async function upsertCollections(
  filter,
  update,
  logs = [],
  options = {}
) {
  logger.trace("upsertCollections filter:", filter);
  logger.trace("upsertCollections update:", update);

  const { corpID, paymentStatus, legalAcceptedDate, ...restUpdate } = update;

  /** @type {import('mongodb').UpdateFilter<CollectionsDocument>} */
  const updateDoc = {
    $set: {
      ...restUpdate,
      ...(paymentStatus && { paymentStatus }),
    },
    $addToSet: {
      logs: { $each: logs },
    },
    $setOnInsert: {
      ...(paymentStatus ? {} : { status: "COLLECTED" }),
      createdTimestamp: new Date(),
      corpID,
      legalAcceptedDate,
    },
    $currentDate: { updatedTimestamp: { $type: "date" } },
  };

  const result = await Collections.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: true,
    returnDocument: "after",
  });

  return result;
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {CollectionsFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<CollectionsDocument | null>} - The found document or null if not found.
 */
export async function findCollectionsById(id, options = {}) {
  return await Collections.findOne(id, options);
}

/**
 * Upsert a customer document.
 * @param {CollectionsFilter} filter - The filter to find a document.
 * @param {Partial<CollectionsDocument>} updateData - The update payload.
 * @param {CollectionsFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<CollectionsUpdateResult>} - the updated document only
 * @throws {Error}
 */
export async function updateOneCollections(filter, updateData, options = {}) {
  logger.trace("updateOneCollections filter:", filter);
  logger.trace("updateOneCollections update:", updateData);

  const result = await Collections.updateOne(
    filter,
    {
      $set: updateData,
    },
    {
      ...options,
    }
  );

  return result;
}

/**
 * Transform Collections details to API response format. *
 * @param {object} data - Raw data input
 * @returns {Collections}
 */
export function transformCollections(data) {
  /** @type {Partial<Collections>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {Collections} */ (transformed);
}
