// @ts-check

import { z } from "zod";

import { PurposeEnum } from "../../../clients/va.schema.js";
import {
  DateString,
  UpperCaseAlphaNumUnderscore,
} from "../../../helpers/typeDef.js";
import { IDTypeEnum } from "../../../clients/profile.schema.js";

/** @typedef {z.infer<typeof PaymentAddressDVA>} PaymentAddressDVA */
export const PaymentAddressDVA = z.enum(["DVA"]);

/**
 * @typedef {z.infer<typeof CreateVirtualAccountSchema>} CreateVirtualAccount
 */
export const CreateVirtualAccountSchema = z.object({
  paymentAddress: PaymentAddressDVA,
  externalReference: UpperCaseAlphaNumUnderscore,
  corpId: z.string(),
  senderCountryCode: z.enum(["KR"]),
  senderCurrencyCode: z.enum(["KRW"]),
  senderPurposeOfRemittance: PurposeEnum,
  senderBankCode: z.string(),
  senderName: z.string(),
  senderAccountName: z.string(),
  senderAccountNumber: z.string(),
  senderDateOfBirth: DateString,
  legalConsentTermsAndConditionsEFT: z.boolean().optional(),
  legalConsentPersonalInfoUsage: z.boolean().optional(),
  legalConsentPrivacyPolicy: z.boolean().optional(),
  senderAddress: z.string(),
  senderIdType: IDTypeEnum.optional(),
  senderIdNumber: z.string().optional(),
  amount: z.number().positive(),
  legalAcceptedDate: z.boolean().optional(),
});
