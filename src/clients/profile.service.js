// @ts-check
import { BadRequestError } from "../app/middleware/errorHandler.js";
import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

import {
  merchant_get,
  merchant_indv_res,
  merchant_indv_dup_res,
} from "./mocks/profile.js.mock.js";

/**
 * @typedef {import('../clients/profile.schema.js').GetMerchantProfileRequest} GetProfileRequest
 * @typedef {import('../clients/profile.schema.js').MerchantProfile} MerchantProfile
 * @typedef {import('../clients/profile.schema.js').CreateIndividualRequest} CreateIndividualRequest
 * @typedef {import('../clients/profile.schema.js').CreateBankProfileRequest} CreateBankProfileRequest
 */

/**
 * @typedef {Object} ApiProfileResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {MerchantProfile} data
 */

/**
 * @typedef {Object} AlreadyRegisteredResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {string} profileId
 * @property {string} bankAccountId
 */

/**
 * @param {GetProfileRequest} data
 * @returns {Promise<ApiProfileResponse>}
 */
export const getProfileAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {ApiProfileResponse} */ (merchant_get);
    return mockRes;
  }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/profile",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {CreateIndividualRequest} data
 * @returns {Promise<ApiProfileResponse>}
 */
export const createIndividualProfileAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {object} */ (merchant_indv_dup_res);

    if ("data" in mockRes && mockRes.data != null) {
      return /** @type {ApiProfileResponse} */ (mockRes);
    }

    if ("data" in mockRes && mockRes.data == null) {
      throw new BadRequestError("Request failed with status code 400", mockRes);
    }
  }

  const signature = signRequest(data, "POST");

  const res = await clientAPI({
    method: "POST",
    url: "/api/profile/individual",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    data,
  });

  return res;
};

/**
 * @typedef {Object} ApiBankProfileResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {object} data
 */

/**
 * @param {CreateBankProfileRequest} data
 * @returns {Promise<ApiBankProfileResponse>}
 */
export const createBankProfileAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiProfileResponse} */ (merchant_get);
  //   return mockRes;
  // }

  const signature = signRequest(data, "POST");

  const res = await clientAPI({
    method: "POST",
    url: "/api/profile/bankKr",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    data,
  });

  return res;
};
