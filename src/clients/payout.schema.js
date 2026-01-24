// @ts-check
import { z } from "zod";
import { DateString, NumericString } from "../helpers/typeDef.js";
import { PurposeEnum } from "./va.schema.js";

/** @typedef {z.infer<typeof BankCodeEnum>} BankCodeEnum */
const BankCodeEnum = z.enum([
  "SHINHAN",
  "WOORI",
  "KOOKMIN",
  "NONGHYUP",
  "NONGHYUP_COOPERATIVE",
  "HANA",
  "CITI",
  "SAEMAUL",
  "SINHYUP",
  "POST_OFFICE",
  "IBK",
  "KDB",
  "KAKAO_BANK",
  "K_BANK",
  "TOSS_BANK",
  "SC",
  "DAEGU",
  "BUSAN",
  "GWANGJU",
  "JEJU",
  "JEONBUK",
  "KYONGNAM",
  "SAVING_BANK",
  "HSBC",
  "DEUTSCHE",
  "JPMORGAN",
  "BOA",
  "BNP",
  "ICBC",
  "BANK_OF_CHINA",
  "FORESTRY",
  "CONSTRUCTION",
  "SUHYUP",
  "KOREA_INVESTMENT",
  "SAMSUNG_SEC",
  "NH_INVESTMENT",
  "KB_INVESTMENT",
  "DAISHIN",
  "HI_INVESTMENT",
  "SHINHAN_INVESTMENT",
  "KIWOOM",
  "HANWHA_INVESTMENT",
  "MERITZ",
  "KAKAO_SECURITIES",
  "SK_SEC",
  "EBEST",
  "KTB_INVESTMENT",
  "KOREA_SECURITY",
  "DB_SEC",
  "MIRAE_ASSET",
  "UNKNOWN",
]);

/** @typedef {z.infer<typeof PayoutStatusEnum>} PayoutStatus */
export const PayoutStatusEnum = z.enum([
  "REGISTERED",
  "REQUIRING_APPROVAL",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
  "REQUIRES_REVIEW",
]);

/**
 * @typedef {z.infer<typeof GetAccountHolderNameInfomationRequestSchema>} GetAccountHolderNameInfomationRequest
 */
export const GetAccountHolderNameInfomationRequestSchema = z.object({
  bankCode: BankCodeEnum,
  bankAccountNumber: NumericString,
});

/** @typedef {z.infer<typeof GetPayoutRequestSchema>} GetPayoutRequest */
export const GetPayoutRequestSchema = z
  .object({
    payoutPartnerReference: z
      .string()
      .min(1, "payoutPartnerReference cannot be empty")
      .optional(),
    payoutId: z.string().min(1, "payoutId cannot be empty").optional(),
  })
  .refine((data) => data.payoutPartnerReference || data.payoutId, {
    message: "Either payoutPartnerReference or payoutId must be provided",
    path: [],
  });

/** @typedef {z.infer<typeof GetPayoutListRequestSchema>} GetPayoutListRequest */
export const GetPayoutListRequestSchema = z.object({
  registrationTimestampFrom: DateString.transform((val) => `${val} 00:00:00`),
  registrationTimestampTo: DateString.transform((val) => `${val} 23:59:59`),
});

/**
 * @typedef {z.infer<typeof PayoutSchema>} Payout
 */
export const PayoutSchema = z.object({
  payoutId: z.string().min(1, "payoutId is required"),
  payoutPartnerReference: z
    .string()
    .min(1, "payoutPartnerReference is required"),
  amount: z.number().positive("amount must be greater than 0"),
  currency: z.string().length(3, "currency must be 3-letter code"),
  status: PayoutStatusEnum,
  failureReason: z
    .string()
    .optional()
    .nullable()
    .describe("Reason for failure if status is FAILED"),
  registrationTimestamp: z.string(),
  registrationId: z.string().min(1, "registrationId is required"),
  updateTimestamp: z.string(),
  updateId: z.string().min(1, "updateId is required"),
  payoutTimestamp: z.string().optional(),
  destinationAccount: z.string().min(1, "destinationAccount is required"),
  destinationBank: z.string().min(1, "destinationBank is required"),
  memo: z.string().optional(),
  failureTimestamp: z.string().optional(),
  purposeCode: z.string().min(1, "purposeCode is required"),
  partnerCode: z.string().min(1, "partnerCode is required"),
  merchantProfileId: z.string().min(1, "merchantProfileId is required"),
  merchantName: z.string(),
  merchantNameMasked: z.string(),
  senderProfileId: z.string().min(1, "senderProfileId is required"),
  senderNameMasked: z.string(),
  beneficiaryProfileId: z.string().min(1, "beneficiaryProfileId is required"),
  beneficiaryNameMasked: z.string(),
  senderType: z.enum(["INDIVIDUAL", "COMPANY"]),
  beneficiaryType: z.enum(["INDIVIDUAL", "COMPANY"]),
  senderNationality: z.string().length(2, "ISO country code"),
  beneficiaryNationality: z.string().length(2, "ISO country code"),
});

/**
 * @typedef {z.infer<typeof CreatePayoutRequestSchema>} CreatePayoutRequest
 */
export const CreatePayoutRequestSchema = z.object({
  payoutPartnerReference: z.string().min(1, "Reference is required"),
  merchantProfileId: z.string().min(1, "Merchant profile ID is required"),
  amount: z.number().positive("Amount must be greater than 0"),
  currency: z.string().length(3, "Currency must be 3 letters"),
  destinationAccount: z.string().min(1, "Destination account is required"),
  destinationBankCode: z.string().min(1, "Destination bank code is required"),
  memo: z.string().optional(),
  senderName: z.string().min(1, "Sender name is required"),
  beneficiaryName: z.string().min(1, "Beneficiary name is required"),
  senderNationality: z.string().length(2, "Use ISO 3166-1 alpha-2 code"),
  beneficiaryNationality: z.string().length(2, "Use ISO 3166-1 alpha-2 code"),
  senderType: z.enum(["INDIVIDUAL", "COMPANY"]),
  beneficiaryType: z.enum(["INDIVIDUAL", "COMPANY"]),
  purposeCode: PurposeEnum,
});

/** @type {Record<BankCodeEnum, string>} */
const BankCodeKR = {
  SHINHAN: "088",
  WOORI: "020",
  KOOKMIN: "004",
  NONGHYUP: "011",
  NONGHYUP_COOPERATIVE: "012",
  HANA: "081",
  CITI: "027",
  SAEMAUL: "045",
  SINHYUP: "048",
  POST_OFFICE: "071",
  IBK: "003",
  KDB: "002",
  KAKAO_BANK: "090",
  K_BANK: "089",
  TOSS_BANK: "092",
  SC: "023",
  DAEGU: "031",
  BUSAN: "032",
  GWANGJU: "034",
  JEJU: "035",
  JEONBUK: "037",
  KYONGNAM: "039",
  SAVING_BANK: "050",
  HSBC: "054",
  DEUTSCHE: "055",
  JPMORGAN: "058",
  BOA: "059",
  BNP: "060",
  ICBC: "062",
  BANK_OF_CHINA: "063",
  FORESTRY: "064",
  CONSTRUCTION: "065",
  SUHYUP: "007",
  KOREA_INVESTMENT: "203",
  SAMSUNG_SEC: "215",
  NH_INVESTMENT: "218",
  KB_INVESTMENT: "235",
  DAISHIN: "238",
  HI_INVESTMENT: "240",
  SHINHAN_INVESTMENT: "243",
  KIWOOM: "247",
  HANWHA_INVESTMENT: "261",
  MERITZ: "262",
  KAKAO_SECURITIES: "263",
  SK_SEC: "264",
  EBEST: "265",
  KTB_INVESTMENT: "266",
  KOREA_SECURITY: "267",
  DB_SEC: "279",
  MIRAE_ASSET: "287",
  UNKNOWN: "000",
};

const bankNameFromCode = Object.fromEntries(
  Object.entries(BankCodeKR).map(([name, code]) => [code, name])
);

/**
 * Get bank code by bank name.
 * @param {string} bankName - Name of the bank
 * @returns {string | undefined} - 3-digit bank code or undefined if not found
 */
export function getBankCode(bankName) {
  return bankNameFromCode[bankName];
}

/**
 * Get bank name by numeric code.
 * @param {string} code - 3-digit bank code
 * @returns {string | undefined} - Bank name or undefined if not found
 */
export function getBankName(code) {
  return bankNameFromCode[code];
}
