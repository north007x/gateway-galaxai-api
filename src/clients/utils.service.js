// @ts-check

import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

/**
 * @typedef {Object} ApiHealthCheckResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {string} data
 */

/**
 * @returns {Promise<ApiHealthCheckResponse>}
 */
export const healthCheckAPI = async () => {
  const signature = signRequest({}, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/health-check",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
  });

  return res;
};
