// @ts-check
import { ObjectId } from "mongodb";
import db from "../config/db.js";
import { z } from "zod";

import createDebugger from "../helpers/debug.js";
import { PayoutStatusEnum } from "../clients/payout.schema.js";
import { NumericString } from "../helpers/typeDef.js";
import { PurposeEnum } from "../clients/va.schema.js";

const logger = createDebugger("model:payout");

/** @typedef {z.infer<typeof PaymentStatusEnum>} PaymentStatus */
export const PaymentStatusEnum = z.enum([
  "CREATED",
  "APPROVED",
  "TRANSFERRING",
  "SETTLED",
  "FAILED",
  "REJECTED",
  "CANCELLED",
]);

/** @typedef {z.infer<typeof BusinessModelEnum>} BusinessModel */
export const BusinessModelEnum = z.enum(["B2B", "B2C", "C2B", "C2C"]);

/** @typedef {z.infer<typeof PayoutDocumentSchema>} PayoutDocument */
export const PayoutDocumentSchema = z.object({
  _id: z.instanceof(ObjectId).optional(), // optional for inserts
  externalReference: z.string(),
  corpId: z.string(),
  businessModel: BusinessModelEnum,
  senderName: z.string(),
  senderCountryCode: z.string().length(2, "Use ISO 3166-1 alpha-2 code"),
  senderNationalityCountryCode: z
    .string()
    .length(2, "Use ISO 3166-1 alpha-2 code")
    .optional(),
  beneficiaryName: z.string(),
  beneficiaryCountryCode: z.string().length(2, "Use ISO 3166-1 alpha-2 code"),

  beneficiaryNationalityCountryCode: z
    .string()
    .length(2, "Use ISO 3166-1 alpha-2 code")
    .optional(),
  amount: z.number().positive("Amount must be greater than 0"),
  product: z.string().length(6, "Currency pairs"),
  beneficiaryCurrencyCode: z.string().length(3, "Currency code"),
  beneficiaryAccountNumber: NumericString,
  beneficiaryBankCode: NumericString.length(3, "BankCode must be 3 digits"),
  senderPurposeOfRemittance: PurposeEnum,
  memo: z.string().optional(),
  paymentStatus: PaymentStatusEnum,
  payoutConfirmId: z.string().optional(),
  payoutStatus: PayoutStatusEnum,
  payoutDate: z.date().optional(),
  updatedAt: z.date().optional(),
  settlementDate: z.date().optional(),
  statusReason: z.string().optional(),
  logApi: z.array(z.any()).optional(),
  gatewayPartner: z.literal("Galaxia"),
  paymentAddress: z.literal("BANK_ACCOUNT"),
  transactionType: z.literal("BANK_TRANSFER"),
});

/** @typedef {import("mongodb").Collection<PayoutDocument>} PayoutCollection */
/** @typedef {import("mongodb").Filter<PayoutDocument>} PayoutFilter */
/** @typedef {import("mongodb").FindOptions<PayoutDocument>} PayoutFindOptions */
/** @typedef {import("mongodb").UpdateFilter<PayoutDocument>} PayoutUpdateFilter */
/** @typedef {import("mongodb").FindOneAndUpdateOptions} PayoutFindOneAndUpdateOptions */
/** @typedef {import("mongodb").ModifyResult<PayoutDocument | null>} PayoutModifyResult */
/** @typedef {import("mongodb").UpdateResult<PayoutDocument>} PayoutUpdateResult */

/** @typedef {import('../utils/logs.js').LogMessage} LogMessage */

/** @type {PayoutCollection} */
const Payout = db.collection("ds_corp_stp_payment");

/**
 * Find a single document from the Payout collection.
 * @param {PayoutFilter} [query={}]
 * @param {PayoutFindOptions} [options={}]
 * @returns {Promise<PayoutDocument[]>}
 */
export async function findPayout(query = {}, options = {}) {
  if (!options.projection) {
    options.projection = defaultProjection();
  }

  return await Payout.find(query, options).toArray();
}

/**
 * Find a single document from the Payout collection.
 * @param {PayoutFilter} query - The query to find a document.
 * @param {PayoutFindOptions=} options - Optional find options.
 * @returns {Promise<PayoutDocument | null>} - The found document or null if not found.
 */
export async function findOnePayout(query, options = {}) {
  if (!options.projection) {
    options.projection = defaultProjection();
  }

  return await Payout.findOne(query, options);
}

/**
 * Find a payment document by its ObjectId.
 * @param {ObjectId} id - The MongoDB ObjectId of the payment document.
 * @param {PayoutFindOptions=} options - Optional find options (e.g., projection).
 * @returns {Promise<PayoutDocument | null>} - The found document or null if not found.
 */
export async function findPayoutById(id, options = {}) {
  return await Payout.findOne(id, options);
}

/**
 * Upsert a customer document.
 * @param {PayoutFilter} filter - The filter to find a document.
 * @param {Partial<PayoutDocument>} updateData - The update payload.
 * @param {Array<LogMessage>} [logs=[]] - Optional array of log entries to add.
 * @param {PayoutFindOneAndUpdateOptions=} options - Optional update options.
 * @returns {Promise<PayoutDocument | null>} - the updated document only
 * @throws {Error}
 */
export async function updateOnePayout(
  filter,
  updateData,
  logs = [],
  options = {}
) {
  logger.trace("updateOnePayout filter:", filter);
  logger.trace("updateOnePayout update:", updateData);

  /** @type {import('mongodb').UpdateFilter<PayoutDocument>} */
  const updateDoc = {
    $set: {
      ...updateData,
    },
    $addToSet: {
      logApi: { $each: logs },
    },
    $currentDate: { updatedAt: { $type: "date" } },
  };

  const result = await Payout.findOneAndUpdate(filter, updateDoc, {
    ...options,
    upsert: false,
    returnDocument: "after",
    projection: defaultProjection(),
  });

  return result;
}

/**
 * Transform Payout details to API response format. *
 * @param {object} data - Raw data input
 * @returns {Payout}
 */
export function transformPayout(data) {
  /** @type {Partial<Payout>} */
  const transformed = {};

  const fields = ["_id"];

  fields.forEach((field) => {
    // @ts-ignore: index signature is not declared but we're sure the keys exist
    transformed[field] = data[field];
  });

  return /** @type {Payout} */ (transformed);
}

function defaultProjection() {
  return {
    _id: 1,
    externalReference: 1,
    corpId: 1,
    businessModel: 1,
    senderName: 1,
    senderCountryCode: 1,
    senderNationalityCountryCode: 1,
    beneficiaryName: 1,
    beneficiaryCountryCode: 1,
    beneficiaryNationalityCountryCode: 1,
    amount: 1,
    product: 1,
    beneficiaryCurrencyCode: 1,
    beneficiaryAccountNumber: 1,
    beneficiaryBankCode: 1,
    senderPurposeOfRemittance: 1,
    memo: 1,
    paymentStatus: 1,
    payoutConfirmId: 1,
    payoutStatus: 1,
    payoutDate: 1,
    updatedAt: 1,
    settlementDate: 1,
    statusReason: 1,
    gatewayPartner: 1,
    paymentAddress: 1,
    transactionType: 1,
    // logApi: 0,
  };
}
