// @ts-check

import { z } from "zod";

import {
  VirtualAccountTypeEnum,
  VirtualAccountStatusEnum,
} from "../../../clients/va.schema.js";
import { DepositStatusEnum } from "../../../clients/deposit.schema.js";
import { PayoutStatusEnum } from "../../../clients/payout.schema.js";

/** @typedef {z.infer<typeof NotificationTypeEnum>} NotificationType */
const NotificationTypeEnum = z.enum([
  "MERCHANT_SUBSCRIPTION_STATUS_UPDATE",
  "VIRTUAL_ACCOUNT_STATUS_UPDATE",
  "DEPOSIT_STATUS_UPDATE",
  "WITHDRAWAL_STATUS_UPDATE",
  "PAYOUT_UPDATE",
]);

/** @typedef {z.infer<typeof MerchantStatusEnum>} MerchantStatus */
export const MerchantStatusEnum = z.enum([
  "INIT",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
]);

/** @typedef {z.infer<typeof MerchantSubscriptionUpdateDataSchema>} MerchantSubscriptionUpdateData */
const MerchantSubscriptionUpdateDataSchema = z.object({
  profileId: z.string(),
  profileSubscriptionId: z.string(),
  serviceCode: z.string(),
  status: MerchantStatusEnum,
  rejectionCode: z.string().nullable().optional(),
});

/** @typedef {z.infer<typeof VirtualAccountStatusUpdateDataSchema>} VirtualAccountStatusUpdateData */
const VirtualAccountStatusUpdateDataSchema = z.object({
  virtualAccountId: z.string(),
  partnerVirtualAccountReference: z.string(),
  virtualAccountNumber: z.string(),
  bankCode: z.string(),
  virtualAccountType: VirtualAccountTypeEnum,
  subMerchantProfileId: z.string(),
  minAmount: z.number().nullable().optional(),
  maxAmount: z.number().nullable().optional(),
  fixedAmount: z.number().nullable().optional(),
  limitType: z.string(),
  status: VirtualAccountStatusEnum,
});

/** @typedef {z.infer<typeof DepositStatusUpdateDataSchema>} DepositStatusUpdateData */
const DepositStatusUpdateDataSchema = z.object({
  virtualAccountNumber: z.string(),
  partnerVirtualAccountReference: z.string(),
  depositId: z.string(),
  depositAmount: z.number(),
  memo: z.string(),
  depositingBank: z.string().nullable().optional(),
  status: DepositStatusEnum,
});

/** @typedef {z.infer<typeof WithdrawalStatusUpdateDataSchema>} WithdrawalStatusUpdateData */
export const WithdrawalStatusUpdateDataSchema = z.object({
  withdrawalId: z.string(),
  withdrawalType: z.string(),
  sourceAmount: z.number(),
  sourceCurrency: z.string(),
  destinationAmount: z.number(),
  destinationCurrency: z.string(),
  status: z.enum(["WITHDRAWAL_IN_REVIEW", "WITHDRAWAL_COMPLETED"]),
});

/** @typedef {z.infer<typeof PayoutStatusUpdateDataSchema>} PayoutStatusUpdateData */
export const PayoutStatusUpdateDataSchema = z.object({
  partnerCode: z.string(),
  payoutId: z.string(),
  partnerReference: z.string(),
  amount: z.number(),
  currency: z.string(),
  status: PayoutStatusEnum,
  failureReason: z.string().nullable(),
  updateTimestamp: z.string(),
  payoutTimestamp: z.string().nullable(),
  failureTimestamp: z.string().nullable(),
});

/** @typedef {z.infer<typeof MerchantSubscriptionUpdateCallbackSchema>} MerchantSubscriptionUpdateCallback */
export const MerchantSubscriptionUpdateCallbackSchema = z.object({
  notificationType: z.literal("MERCHANT_SUBSCRIPTION_STATUS_UPDATE"),
  notificationId: z.string(),
  creationTimestamp: z.string(),
  signature: z.string(),
  data: MerchantSubscriptionUpdateDataSchema,
});

/** @typedef {z.infer<typeof VirtualAccountStatusUpdateCallbackSchema>} VirtualAccountStatusUpdateCallback */
export const VirtualAccountStatusUpdateCallbackSchema = z.object({
  notificationType: z.literal("VIRTUAL_ACCOUNT_STATUS_UPDATE"),
  notificationId: z.string(),
  creationTimestamp: z.string(),
  signature: z.string(),
  data: VirtualAccountStatusUpdateDataSchema,
});

/** @typedef {z.infer<typeof DepositStatusUpdateCallbackSchema>} DepositStatusUpdateCallback */
export const DepositStatusUpdateCallbackSchema = z.object({
  notificationType: z.literal("DEPOSIT_STATUS_UPDATE"),
  notificationId: z.string(),
  creationTimestamp: z.string(),
  signature: z.string(),
  data: DepositStatusUpdateDataSchema,
});

/** @typedef {z.infer<typeof WithdrawalStatusUpdateCallbackSchema>} WithdrawalStatusUpdateCallback */
export const WithdrawalStatusUpdateCallbackSchema = z.object({
  notificationType: z.literal("WITHDRAWAL_STATUS_UPDATE"),
  notificationId: z.string(),
  creationTimestamp: z.string(),
  signature: z.string(),
  data: WithdrawalStatusUpdateDataSchema,
});

/** @typedef {z.infer<typeof PayoutStatusUpdateCallbackSchema>} PayoutStatusUpdateCallback */
export const PayoutStatusUpdateCallbackSchema = z.object({
  notificationType: z.literal("PAYOUT_UPDATE"),
  notificationId: z.string(),
  creationTimestamp: z.string(),
  signature: z.string(),
  data: PayoutStatusUpdateDataSchema,
});

/** @typedef {z.infer<typeof CallbackBodySchema>} CallbackBody */
export const CallbackBodySchema = z.discriminatedUnion("notificationType", [
  MerchantSubscriptionUpdateCallbackSchema,
  VirtualAccountStatusUpdateCallbackSchema,
  DepositStatusUpdateCallbackSchema,
  WithdrawalStatusUpdateCallbackSchema,
  PayoutStatusUpdateCallbackSchema,
]);
