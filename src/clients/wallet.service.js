// @ts-check

import { clientAPI } from "../helpers/request.js";
import { signRequest } from "../helpers/signature.js";

/**
 * @typedef {import('../clients/wallet.schema.js').WalletListResponseSchema} WalletListResponse
 * @typedef {import('../clients/wallet.schema.js').GetWalletHistoryRequest} GetWalletHistoryRequest
 * @typedef {import('../clients/wallet.schema.js').WalletHistoryResponse} WalletHistoryResponse
 */

/**
 * @typedef {Object} ApiWalletListResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {[WalletListResponse]} data
 */

/**
 * @typedef {Object} ApiWalletHistoryResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {[WalletHistoryResponse]} data
 */

/**
 * @returns {Promise<ApiWalletListResponse>}
 */
export const getWalletListAPI = async () => {
  const signature = signRequest({}, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/wallet/list",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
  });

  return res;
};

/**
 * @param {GetWalletHistoryRequest} data
 * @returns {Promise<ApiWalletHistoryResponse>}
 */
export const getWalletHistoryAPI = async (data) => {
  const signature = signRequest(data, "GET");

  const res = await clientAPI({
    method: "GET",
    url: "/api/wallet/history",
    headers: {
      "X-Nonce": signature?.nonce,
      "X-Signature": signature?.signature,
    },
    params: data,
  });

  return res;
};
