// @ts-check
import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

/**
 * @typedef {import('./payout.schema.js').GetAccountHolderNameInfomationRequest} GetAccountHolderNameInfomationRequest
 * @typedef {import('./payout.schema.js').GetPayoutRequest} GetPayoutRequest
 * @typedef {import('./payout.schema.js').GetPayoutListRequest} GetPayoutListRequest
 * @typedef {import('./payout.schema.js').Payout} Payout
 * @typedef {import('./payout.schema.js').CreatePayoutRequest} CreatePayoutRequest
 */

/**
 * @typedef {Object} ApiPayoutResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {Payout} data
 */

/**
 * @param {GetAccountHolderNameInfomationRequest} data
 * @returns {Promise<ApiPayoutResponse>}
 */
export const getAccountHolderNameInfomationAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/payout/accountInformation",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {GetPayoutRequest} data
 * @returns {Promise<ApiPayoutResponse>}
 */
export const getPayoutAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/payout",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {GetPayoutListRequest} data
 * @returns {Promise<ApiPayoutResponse>}
 */
export const getPayoutListAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/payout/list",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {CreatePayoutRequest} data
 * @returns {Promise<ApiPayoutResponse>}
 */
export const createPayoutAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "POST");

  const res = await clientAPI({
    method: "POST",
    url: "/api/payout",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    data,
  });

  return res;
};
