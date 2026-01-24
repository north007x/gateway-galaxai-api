// @ts-check
import { z } from "zod";
import { PurposeEnum } from "./va.schema.js";

/** @typedef {z.infer<typeof DepositStatusEnum>} DepositStatus */
export const DepositStatusEnum = z.enum([
  "PREPARATION_REQUIRED",
  "COMPLIANCE_REVIEW",
  "DEPOSITED",
  "AVAILABLE",
  "FROZEN",
  "WITHDRAWAL_IN_REVIEW",
  "WITHDRAWAL_COMPLETED",
  "REFUND_PENDING",
  "REFUND_FUNDING_NEEDED",
  "REFUND_READY",
  "REFUND_IN_PROGRESS",
  "REFUND_FAILED",
  "REFUNDED"
]);

/** @typedef {z.infer<typeof GetDepositRequestSchema>} GetDepositRequest */
export const GetDepositRequestSchema = z.object({
  depositId: z.string().min(1, "depositId cannot be empty").optional(),
});

/**
 * @typedef {z.infer<typeof DepositSchema>} Deposit
 */
export const DepositSchema = z.object({
  virtualAccountNumber: z.string(),
  partnerVirtualAccountReference: z.string(),
  depositId: z.string().uuid(),
  depositAmount: z.number(),
  memo: z.string(),
  depositingBank: z.string(),
  status: z.literal("DEPOSITED"),
  statusUpdates: z.array(
    z.object({
      status: z.literal("DEPOSITED"),
      registrationTimestamp: z.date(),
    })
  ),
});

/**
 * @typedef {z.infer<typeof CreateDepositRequestSchema>} CreateDepositRequest
 */
export const CreateDepositRequestSchema = z.object({
  partnerDepositReference: z.string(),
  subMerchantProfileId: z.string(),
  bankCode: z.string().optional(),
  depositType: DepositStatusEnum,
  fixedAmount: z.number().positive().optional(),
  senderProfileId: z.string().optional(),
  payerProfileId: z.string().optional(),
  beneficiaryProfileId: z.string(),
  purposeCode: PurposeEnum,
  accountHolderName: z.string().optional(),
  goodsName: z.string().optional(),
  expirationDate: z.string().optional(),
  expirationTimestamp: z.string().optional(),
  senderBankAccountId: z.string().optional(),
  expectedMemo: z.string().optional(),
  senderFullname: z.string().optional(),
});
