// @ts-check
import { BadRequestError } from "../app/middleware/errorHandler.js";
import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

import { va_kyc_onetime_res, va_kyc_onetime_dup_res } from "./mocks/va.mock.js";

/**
 * @typedef {import('./va.schema.js').GetVirtualAccountRequest} GetVirtualAccountRequest
 * @typedef {import('./va.schema.js').VirtualAccount} VirtualAccount
 * @typedef {import('./va.schema.js').CreateVirtualAccountRequest} CreateVirtualAccountRequest
 */

/**
 * @typedef {Object} ApiVirtualAccountResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {VirtualAccount} data
 */

/**
 * @typedef {Object} AlreadyRegisteredResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 */

/**
 * @param {GetVirtualAccountRequest} data
 * @returns {Promise<ApiVirtualAccountResponse>}
 */
export const getVirtualAccountAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {ApiVirtualAccountResponse} */ (
      va_kyc_onetime_res
    );
    return mockRes;
  }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/virtualAccount",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {GetVirtualAccountRequest} data
 * @returns {Promise<ApiVirtualAccountResponse>}
 */
export const getVirtualAccountListAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {ApiVirtualAccountResponse} */ (
      va_kyc_onetime_res
    );
    return mockRes;
  }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/virtualAccount/list",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {CreateVirtualAccountRequest} data
 * @returns {Promise<ApiVirtualAccountResponse>}
 */
export const generateVirtualAccountAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {object} */ (va_kyc_onetime_dup_res);

    if ("data" in mockRes && mockRes.data != null) {
      return /** @type {ApiVirtualAccountResponse} */ (mockRes);
    }

    if ("data" in mockRes && mockRes.data == null) {
      throw new BadRequestError("Request failed with status code 400", mockRes);
    }
  }

  const signature = signRequest(data, "POST");

  const res = await clientAPI({
    method: "POST",
    url: "/api/virtualAccount",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    data,
  });

  return res;
};
