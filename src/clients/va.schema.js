// @ts-check
import { z } from "zod";

/** @typedef {z.infer<typeof VirtualAccountTypeEnum>} VirtualAccountType */
export const VirtualAccountTypeEnum = z.enum([
  "ONE_TIME",
  "REUSABLE",
  "KYC_ONE_TIME",
  "KYC_REUSABLE",
]);

/** @typedef {z.infer<typeof VirtualAccountStatusEnum>} VirtualAccountStatus */
export const VirtualAccountStatusEnum = z.enum([
  "INIT",
  "IN_REVIEW",
  "PREPARING_SETUP",
  "OPEN",
  "CLOSED",
  "TIMED_OUT",
  "PAUSED",
  "SUSPENDED",
  "REJECTED",
]);

/** @typedef {z.infer<typeof PurposeEnum>} Purpose */
export const PurposeEnum = z.enum([
  "E_COMMERCE",
  "SALES_OF_GOODS",
  "SALES_OF_SERVICES",
  "TUITION_PAYMENT",
  "TRAVEL_EXPENSES",
  "UTILITY_PAYMENT",
  "RENT_OR_MORTGAGE_PAYMENT",
  "MEDICAL_PAYMENT",
  "MEDICAL_INSURANCE_PAYMENT",
  "ENTERTAINMENT_PAYMENT",
  "REFUND",
  "PREFUNDING",
  "RETAIL_TRADE",
  "WHOLESALE_TRADE",
  "ECOMMERCE",
  "DROPSHIPPING",
  "LOGISTICS",
  "PAYMENT_GATEWAY",
  "FINTECH",
  "FX_TRADING",
  "CRYPTOCURRENCY",
  "SECURITIES_TRADING",
  "INVESTMENT_SERVICES",
  "INSURANCE_SERVICES",
  "BANKING",
  "AFFILIATE_PAYMENTS",
  "CONTENT_MONETIZATION",
  "SUBSCRIPTION_SERVICES",
  "CONTENT_CREATION",
  "VIDEO_PRODUCTION",
  "STREAMING_SERVICES",
  "PODCASTING",
  "DIGITAL_ART",
  "SOCIAL_MEDIA_INFLUENCING",
  "AFFILIATE_MARKETING",
  "AD_REVENUE",
  "SOFTWARE_DEVELOPMENT",
  "CLOUD_SERVICES",
  "DIGITAL_MARKETING",
  "CONSULTING",
  "DATA_ANALYTICS",
  "RAW_MATERIAL_SALES",
  "CHEMICALS_TRADE",
  "METALS_TRADE",
  "AGRICULTURAL_PRODUCTS",
  "ENERGY_RESOURCES",
  "CUSTOMER_SUPPORT",
  "ADVERTISING",
  "TUITION_PAYMENTS",
  "EVENT_MANAGEMENT",
]);

/** @typedef {z.infer<typeof GetVirtualAccountRequestSchema>} GetVirtualAccountRequest */
export const GetVirtualAccountRequestSchema = z
  .object({
    partnerVirtualAccountReference: z
      .string()
      .min(1, "partnerVirtualAccountReference cannot be empty")
      .optional(),
    virtualAccountId: z
      .string()
      .min(1, "virtualAccountId cannot be empty")
      .optional(),
    virtualAccountNumber: z
      .string()
      .min(1, "virtualAccountNumber cannot be empty")
      .optional(),
  })
  .refine(
    (data) =>
      data.partnerVirtualAccountReference ||
      data.virtualAccountId ||
      data.virtualAccountNumber,
    {
      message:
        "Either partnerVirtualAccountReference, virtualAccountId or virtualAccountNumber must be provided",
      path: [],
    }
  );

/**
 * @typedef {z.infer<typeof VirtualAccountSchema>} VirtualAccount
 */
export const VirtualAccountSchema = z.object({
  partnerCode: z.string(),
  virtualAccountId: z.string(),
  partnerVirtualAccountReference: z.string(),
  subMerchantProfileId: z.string(),
  senderProfileId: z.string(),
  payerProfileId: z.string().nullable(),
  beneficiaryProfileId: z.string(),
  status: VirtualAccountStatusEnum,
  virtualAccountNumber: z.string(),
  bankCode: z.string(),
  bankName: z.string(),
  bankNameKo: z.string(),
  virtualAccountType: VirtualAccountTypeEnum,
  minAmount: z.number().nullable(),
  maxAmount: z.number().nullable(),
  fixedAmount: z.number().nullable(),
  purposeCode: z.string(),
  registrationTimestamp: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  openingTimestamp: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" })
    .nullable(),
  expirationTimestamp: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  updateTimestamp: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" }),
  closingTimestamp: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), { message: "Invalid date" })
    .nullable(),
  senderBankAccountId: z.string(),
  closingAmountReceived: z.number().nullable(),
  closingDepositId: z.string().nullable(),
  virtualAccountHolderName: z.string(),
  expectedMemo: z.string().nullable().optional(),
});

/**
 * @typedef {z.infer<typeof CreateVirtualAccountRequestSchema>} CreateVirtualAccountRequest
 */
export const CreateVirtualAccountRequestSchema = z.object({
  partnerVirtualAccountReference: z.string(),
  subMerchantProfileId: z.string(),
  bankCode: z.string().optional(),
  virtualAccountType: VirtualAccountTypeEnum,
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
