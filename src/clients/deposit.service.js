// @ts-check
import { BadRequestError } from "../app/middleware/errorHandler.js";
import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

import { va_kyc_onetime_res, va_kyc_onetime_dup_res } from "./mocks/va.mock.js";

/**
 * @typedef {import('./deposit.schema.js').GetDepositRequest} GetDepositRequest
 * @typedef {import('./deposit.schema.js').Deposit} Deposit
 * @typedef {import('./deposit.schema.js').CreateDepositRequest} CreateDepositRequest
 */

/**
 * @typedef {Object} ApiDepositResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {Deposit} data
 */

/**
 * @param {GetDepositRequest} data
 * @returns {Promise<ApiDepositResponse>}
 */
export const getDepositAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/deposit",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

/**
 * @param {GetDepositRequest} data
 * @returns {Promise<ApiDepositResponse>}
 */
export const getDepositListAPI = async (data) => {
  // if (process.env.NODE_ENV === "development-local") {
  //   const mockRes = /** @type {ApiDepositResponse} */ (va_kyc_onetime_res);
  //   return mockRes;
  // }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/deposit/list",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};

// /**
//  * @param {RefundDepositRequest} data
//  * @returns {Promise<ApiRefundDepositResponse>}
//  */
// export const refundDepositAPI = async (data) => {
//   if (process.env.NODE_ENV === "development-local") {
//     const mockRes = /** @type {object} */ (va_kyc_onetime_dup_res);

//     if ("data" in mockRes && mockRes.data != null) {
//       return /** @type {ApiDepositResponse} */ (mockRes);
//     }

//     if ("data" in mockRes && mockRes.data == null) {
//       throw new BadRequestError("Request failed with status code 400", mockRes);
//     }
//   }

//   const signature = signRequest(data, "POST");

//   const res = await clientAPI({
//     method: "POST",
//     url: "/api/deposit/refund",
//     headers: {
//       "X-Nonce": signature?.nonce,
//       "X-Signature": signature?.signature,
//     },
//     data,
//   });

//   return res;
// };
