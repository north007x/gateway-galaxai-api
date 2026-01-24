// @ts-check
import { CustomError } from "../app/middleware/errorHandler.js";
import { createIndividualProfileAPI } from "../clients/profile.service.js";
import createDebugger from "../helpers/debug.js";
import { upsertSender } from "../models/sender.model.js";
import { logMessage } from "../utils/logs.js";

const logger = createDebugger("lib:profile");

/**
 * @typedef {import('../app/middleware/errorHandler.js').ApiClientErrorResponse} ApiClientErrorResponse
 * @typedef {import('../app/services/sva/sva.schema.js').CreateVirtualAccount} CreateVirtualAccount
 * @typedef {import('../clients/profile.schema.js').CreateIndividualRequest} CreateIndividualRequest
 * @typedef {import('../clients/profile.service.js').ApiProfileResponse} ApiProfileResponse
 * @typedef {import('../clients/profile.service.js').AlreadyRegisteredResponse} AlreadyRegisteredResponse
 * @typedef {import('../models/sender.model.js').SenderDocument} SenderDocument
 */

/**
 * @param {CreateVirtualAccount} data
 * @returns {Promise<SenderDocument | null>}
 */
export const initSenderProfile = async (data) => {
  const { corpId } = data;
  let requestData;

  try {
    requestData = transformToCreateIndividualRequest(data);
    const res = await createIndividualProfileAPI(requestData);

    const {
      data: { profileId },
    } = res;

    const logs = logMessage("Create Individual Profile API", profileId, {
      corpId,
      rawData: data,
      payload: requestData,
      result: res,
    });

    const docs = await upsertSender(
      { profileId },
      transformSenderProfileDocs(data, res),
      logs,
      {
        projection: {
          profileId: 1,
          bankAccountId: 1,
        },
      }
    );

    return docs;
  } catch (error) {
    if (error instanceof CustomError) {
      const hasRegistered = getAlreadyRegistered(error);
      if (hasRegistered) {
        const { profileId } = hasRegistered;

        const logs = logMessage("Create Individual Profile API", profileId, {
          corpId,
          rawData: data,
          payload: requestData,
          result: hasRegistered,
        });

        const docs = await upsertSender(
          { profileId },
          transformSenderProfileDocs(data, hasRegistered),
          logs,
          {
            projection: {
              profileId: 1,
              bankAccountId: 1,
            },
          }
        );

        return docs;
      }
      throw new CustomError(
        "Sender's profile creation failed.",
        error.statusCode,
        error
      );
    }
    logger.error("Sender's profile creation failed.", error);
    throw new CustomError("Sender's profile creation failed.");
  }
};

/**
 * @param {CreateVirtualAccount} data
 * @returns {CreateIndividualRequest}
 */
function transformToCreateIndividualRequest(data) {
  return {
    partnerProfileReference: generateSenderProfileReference(data),
    fullname: data.senderAccountName,
    // fullnameKo: "",
    givenNames: data.senderAccountName,
    lastName: data.senderAccountName,
    ...(data.senderIdNumber && { idNumber: data.senderIdNumber }),
    ...(data.senderIdType && { idType: data.senderIdType }),
    email: data.senderEmail || "",
    phoneNumber: "",
    phoneCountryCode: data.senderCountryCode,
    address: {
      address1: data.senderAddress,
      address2: "",
      countryCode: data.senderCountryCode,
      city: "",
      province: "",
      state: "",
      zipCode: "",
    },
    dateOfBirth: data.senderDateOfBirth,
    bankInformation: {
      dateOfBirth: data.senderDateOfBirth.replace(/-/g, "").slice(2, 8),
      bankAccountNumber: data.senderAccountNumber,
      bankCode: data.senderBankCode,
      accountHolderName: data.senderAccountName,
    },
  };
}

/**
 * @param {CreateVirtualAccount} data
 * @returns {string}
 */
function generateSenderProfileReference({
  paymentAddress,
  senderDateOfBirth,
  senderAccountNumber,
}) {
  return `${paymentAddress}_${senderDateOfBirth.replace(
    /-/g,
    ""
  )}_${senderAccountNumber}`;
}

/**
 * @param {ApiClientErrorResponse} data
 * @returns {AlreadyRegisteredResponse | false}
 */
function extractProfileIds(data) {
  if (!data?.resultMessage) return false;

  const regex = /profileId\[([^\]]+)\], bankAccountKrId\[([^\]]+)\]/i;
  const match = data.resultMessage.match(regex);

  if (!match) return false;

  const [, profileId, bankAccountId] = match;
  return {
    resultCode: data.resultCode,
    resultMessage: data.resultMessage,
    profileId,
    bankAccountId,
  };
}

/**
 * @param {CustomError} error
 * @returns {AlreadyRegisteredResponse | false}
 */
function getAlreadyRegistered(error) {
  const apiError = /** @type {ApiClientErrorResponse | undefined} */ (
    error.errors
  );

  if (apiError && apiError.resultCode === "PROFILE_ALREADY_REGISTERED") {
    return extractProfileIds(apiError);
  }

  return false;
}

/**
 * @param {CreateVirtualAccount} args
 * @param {ApiProfileResponse | AlreadyRegisteredResponse} profile
 * @returns {Object}
 */
function transformSenderProfileDocs(args, profile) {
  const { corpId, legalAcceptedDate } = args;
  if ("data" in profile && profile.data) {
    const { data } = /** @type {ApiProfileResponse} */ (profile);
    const { bankAccountKrList } = data || {};

    return {
      ...data,
      ...(bankAccountKrList?.length && {
        bankAccountId: bankAccountKrList[0].bankAccountId,
      }),
      corpId,
      legalAcceptedDate,
    };
  }

  const { profileId, bankAccountId } =
    /** @type {AlreadyRegisteredResponse} */ (profile);
  return {
    profileId,
    bankAccountId,
    corpId,
    legalAcceptedDate,
  };
}
