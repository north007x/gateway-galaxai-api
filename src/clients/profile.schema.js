// @ts-check
import { z } from "zod";
import { DateString, UpperCaseAlphaNumUnderscore } from "../helpers/typeDef.js";

/** @typedef {z.infer<typeof GetMerchantProfileRequestSchema>} GetMerchantProfileRequest */
export const GetMerchantProfileRequestSchema = z
  .object({
    partnerProfileReference: UpperCaseAlphaNumUnderscore.optional(),
    profileId: z.string().min(1, "profileId cannot be empty").optional(),
  })
  .refine((data) => data.partnerProfileReference || data.profileId, {
    message: "Either partnerProfileReference or profileId must be provided",
    path: [],
  });

/** @typedef {z.infer<typeof MerchantProfileSchama>} MerchantProfile */
export const MerchantProfileSchama = z.object({
  partnerCode: z.string().optional(),
  profileId: z.string(),
  partnerProfileReference: z.string(),
  profileType: z.string().optional(),
  name: z.string().optional(),
  nameKo: z.string().nullable().optional(),
  subMerchantYn: z.enum(["Y", "N"]).optional(),
  companyInformation: z
    .object({
      nameMasked: z.string().optional(),
      nameKoMasked: z.string().nullable().optional(),
      registrationNumberMasked: z.string().optional(),
      establishmentDate: DateString,
      industry1: z.string().optional(),
      industry2: z.string().nullable().optional(),
      industry3: z.string().nullable().optional(),
      emailMasked: z.string().nullable().optional(),
      phoneNumberMasked: z.string().nullable().optional(),
      phoneCountryCode: z.string().nullable().optional(),
      website: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  supplementaryInformation: z
    .object({
      ceoNameMasked: z.string().optional(),
      ceoDateOfBirth: DateString.nullable().optional(),
      ceoIdNumberMasked: z.string().nullable().optional(),
      ceoIdType: z.string().nullable().optional(),
      ceoNationality: z.string().nullable().optional(),
      personInChargeNameMasked: z.string().nullable().optional(),
      personInChargePosition: z.string().nullable().optional(),
      personInChargePhoneNumberMasked: z.string().nullable().optional(),
      personInChargeEmailMasked: z.string().nullable().optional(),
      salesCurrency: z.string().nullable().optional(),
      salesYear1: z.number().int().nullable().optional(),
      salesAmount1: z.number().nullable().optional(),
      salesYear2: z.number().int().nullable().optional(),
      salesAmount2: z.number().nullable().optional(),
      salesYear3: z.number().int().nullable().optional(),
      salesAmount3: z.number().nullable().optional(),
      comment: z.string().nullable().optional(),
    })
    .optional(),
  establishmentAddress: z
    .object({
      address1: z.string().optional(),
      address2: z.string().optional(),
      countryCode: z.string().optional(),
      city: z.string().optional(),
      province: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
    })
    .optional(),
  headOfficeAddress: z
    .object({
      address1: z.string().optional(),
      address2: z.string().optional(),
      countryCode: z.string().optional(),
      city: z.string().optional(),
      province: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
    })
    .optional(),
  businessLocation: z
    .object({
      address1: z.string().optional(),
      address2: z.string().optional(),
      countryCode: z.string().optional(),
      city: z.string().optional(),
      province: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
    })
    .optional(),
  individualInformation: z
    .object({
      fullnameMasked: z.string().optional(),
      fullnameKoMasked: z.string().optional(),
      dateOfBirth: DateString.optional(),
      givenNamesMasked: z.string().optional(),
      lastNameMasked: z.string().optional(),
      idNumberMasked: z.string().optional(),
      idType: z.string().optional(),
      emailMasked: z.string().optional(),
      phoneNumberMasked: z.string().optional(),
      phoneCountryCode: z.string().optional(),
      businessLocation: z
        .object({
          address1: z.string().optional(),
          address2: z.string().optional(),
          countryCode: z.string().optional(),
          city: z.string().optional(),
          province: z.string().optional(),
          state: z.string().optional(),
          zipCode: z.string().optional(),
        })
        .optional(),
    })
    .nullable()
    .optional(),
  registrationId: z.string().optional(),
  bankAccountKrList: z
    .array(
      z.object({
        bankAccountId: z.string().optional(),
        bankAccountNumber: z.string().optional(),
        bankCode: z.string().optional(),
        idNumber: z.string().optional(),
        idType: z.string().optional(),
        accountHolderName: z.string().optional(),
      })
    )
    .optional(),
});

/** @typedef {z.infer<typeof IDTypeEnum>} IDType */
export const IDTypeEnum = z.enum([
  "DRIVER_LICENSE",
  "PASSPORT",
  "FOREIGN_RESIDENT_CARD",
  "ID_CARD",
  "COMPANY_REGISTRATION",
  "DATE_OF_BIRTH",
]);

/** @typedef {z.infer<typeof AddressSchema>} Address */
const AddressSchema = z.object({
  address1: z.string().optional(),
  address2: z.string().optional(),
  countryCode: z.string().length(2, "Country code must be 2 letters"),
  city: z.string().optional(),
  province: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
});

/** @typedef {z.infer<typeof BankInformationSchema>} BankInformation */
const BankInformationSchema = z.object({
  dateOfBirth: z.string().regex(/^\d{6}$/, "Must be YYMMDD"),
  bankAccountNumber: z.string(),
  bankCode: z.string(),
  accountHolderName: z.string().optional(),
});

/** @typedef {z.infer<typeof CreateIndividualRequestSchema>} CreateIndividualRequest */
export const CreateIndividualRequestSchema = z.object({
  partnerProfileReference: UpperCaseAlphaNumUnderscore,
  fullname: z.string(),
  fullnameKo: z.string().optional(),
  givenNames: z.string().optional(),
  lastName: z.string(),
  idNumber: z.string().optional(),
  idType: IDTypeEnum.optional(),
  email: z.string().email(),
  phoneNumber: z.string().optional(),
  phoneCountryCode: z.string().length(2).optional(),
  address: AddressSchema.optional(),
  dateOfBirth: DateString,
  bankInformation: BankInformationSchema,
});

/** @typedef {z.infer<typeof CreateBankProfileRequestSchema>} CreateBankProfileRequest */
export const CreateBankProfileRequestSchema = z.object({
  profileId: z.string(),
  idType: IDTypeEnum.optional(),
  idNumber: z.string().optional(),
  bankAccountNumber: z.string(),
  bankCode: z.string(),
  accountHolderName: z.string().optional(),
});
