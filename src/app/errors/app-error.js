// @ts-check
/**
 * Base application error
 */
export class AppError extends Error {
  /**
   * @param {number} status - HTTP status code
   * @param {string} message - Human readable message
   * @param {string} code - Machine readable error code
   * @param {unknown} [error=null] - Extra error payload
   */
  constructor(status, message, code, error = null) {
    super(message);

    this.status = status;
    this.code = code;
    this.error = error;

    // Required for proper instanceof checks
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * @typedef {Object} ApiClientErrorResponse
 * @property {string} resultCode
 * @property {string} resultMessage
 * @property {object | null} data
 * @property {string} paging
 */

export class ApiClientError extends Error {
  /**
   * @param {ApiClientErrorResponse} param
   */
  constructor({ resultCode, resultMessage, data, paging }) {
    super(resultMessage);
    this.resultCode = resultCode;
    this.resultMessage = resultMessage;
    this.data = data ?? null;
    this.paging = paging ?? "";
  }
}
