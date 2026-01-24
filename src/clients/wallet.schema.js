// @ts-check
import { z } from "zod";

/** @typedef {z.infer<typeof GetWalletHistoryRequestSchema>} GetWalletHistoryRequest */
export const GetWalletHistoryRequestSchema = z.object({
  walletId: z.string(),
  transactionId: z.string().optional(),
  registrationTimestampFrom: z.string().optional(),
  registrationTimestampTo: z.string().optional(),
  page: z.string().optional(),
  size: z.string().optional(),
});

/** @typedef {z.infer<typeof WalletListResponseSchema>} WalletListResponse */
export const WalletListResponseSchema = z.object({
  walletId: z.string(),
  type: z.string(),
  balance: z.number(),
  currency: z.string(),
  disabled: z.boolean(),
});

/** @typedef {z.infer<typeof WalletHistoryResponseSchema>} WalletHistoryResponse */
export const WalletHistoryResponseSchema = z.object({
  partnerCode: z.string(),
  walletId: z.string(),
  currency: z.string(),
  balance: z.number(),
  beforeBalance: z.number(),
  amount: z.number(),
  type: z.string(),
  transactionCategory: z.string(),
  reasonCode: z.string(),
  transactionId: z.string(),
  registrationTimestamp: z.string(),
});
