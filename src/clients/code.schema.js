// @ts-check
import { z } from "zod";

/** @typedef {z.infer<typeof CodeGroupEnum>} CodeGroupEnum */
const CodeGroupEnum = z.enum([
  "BANK_CODE",
  "COMPANY_CATEGORY",
  "COUNTRY_CODE",
  "CURRENCY_CODE",
  "DEPOSIT_STATUS",
  "ID_TYPE",
  "INDUSTRY_CODE",
  "PROFILE_SUBSCRIPTION_REJECTION_CODE",
  "PROFILE_SUBSCRIPTION_STATUS",
  "PROFILE_TYPE",
  "SERVICE_CODE",
  "TRANSACTION_PURPOSE",
  "VIRTUAL_ACCOUNT_STATUS",
  "VIRTUAL_ACCOUNT_TYPE",
  "WALLET_DEDUCTION_TYPE",
  "WALLET_REASON_CODE",
  "WALLET_TRANSACTION_CATEGORY",
  "WALLET_TYPE",
  "WITHDRAWALSTATUS",
  "WITHDRAWAL_TYPE",
  "PAYOUT_STATUS",
]);

/** @typedef {z.infer<typeof GetCodeRequestSchema>} GetCodeRequest */
export const GetCodeRequestSchema = z.object({
  codeGroup: CodeGroupEnum,
});

/**
 * @typedef {z.infer<typeof CodeObjectSchema>} CodeObject
 */
const CodeObjectSchema = z.object({
  code: z.string(),
  description: z.string(),
  descriptionKo: z.string(),
});

/**
 * @typedef {z.infer<typeof CodeGroupObjectSchema>} CodeGroupObject
 */
const CodeGroupObjectSchema = z.object({
  codeGroup: z.string(),
  codes: z.array(CodeObjectSchema),
  description: z.string().optional(),
});

/**
 * @typedef {z.infer<typeof CodeResponseSchema>} CodeResponse
 */
export const CodeResponseSchema = z.object({
  codes: z.array(CodeGroupObjectSchema),
});
