// @ts-check
import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

import { get_COUNTRY_CODE } from "./mocks/codes.mock.js";

/**
 * @typedef {import('./code.schema.js').GetCodeRequest} GetCodeRequest
 * @typedef {import('./code.schema.js').CodeResponse} CodeResponse
 */

/**
 * @typedef {Object} ApiCodeResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {CodeResponse} data
 */

/**
 * @param {GetCodeRequest} data
 * @returns {Promise<ApiCodeResponse>}
 */
export const getCodeAPI = async (data) => {
  if (process.env.NODE_ENV === "development-local") {
    const mockRes = /** @type {ApiCodeResponse} */ (get_COUNTRY_CODE);
    return mockRes;
  }

  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/codes",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};
