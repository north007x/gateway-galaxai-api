// @ts-check
import axios from "axios";
import debug from "./debug.js";
import { client } from "../config/env.js";
import {
  BadRequestError,
  CustomError,
  UnauthorizedError,
} from "../app/middleware/errorHandler.js";

const logger = debug("helpers:request");

/**
 * Network and HTTP error mapping with equivalent status codes
 * @type {Record<string | number, { message: string, statusCode: number }>}
 */
const errorCodes = {
  // Connection & Timeout
  ECONNABORTED: {
    message: "Request aborted (timeout reached)",
    statusCode: 504,
  },
  ETIMEDOUT: { message: "Connection timed out", statusCode: 504 },
  ECONNRESET: { message: "Connection was reset by the peer", statusCode: 502 },
  ECONNREFUSED: { message: "Server refused the connection", statusCode: 502 },

  // DNS-related
  ENOTFOUND: { message: "DNS lookup failed (host not found)", statusCode: 502 },
  EAI_AGAIN: {
    message: "DNS lookup timed out (temporary DNS error)",
    statusCode: 504,
  },

  // Host/Network unreachable
  EHOSTUNREACH: { message: "Host is unreachable", statusCode: 502 },
  ENETUNREACH: { message: "Network is unreachable", statusCode: 502 },

  // Socket errors
  EPIPE: {
    message: "Broken pipe (connection closed unexpectedly)",
    statusCode: 502,
  },
  ENETRESET: { message: "Network connection reset", statusCode: 502 },
  ESHUTDOWN: { message: "Socket is shutting down", statusCode: 502 },

  // TLS/SSL
  CERT_HAS_EXPIRED: { message: "SSL certificate has expired", statusCode: 502 },
  DEPTH_ZERO_SELF_SIGNED_CERT: {
    message: "Self-signed SSL certificate not trusted",
    statusCode: 502,
  },
  UNABLE_TO_VERIFY_LEAF_SIGNATURE: {
    message: "SSL certificate verification failed",
    statusCode: 502,
  },

  // HTTP 5xx Server Errors
  500: { message: "Internal Server Error", statusCode: 500 },
  501: { message: "Not Implemented", statusCode: 501 },
  502: { message: "Bad Gateway", statusCode: 502 },
  503: { message: "Service Unavailable", statusCode: 503 },
  504: { message: "Gateway Timeout", statusCode: 504 },
  505: { message: "HTTP Version Not Supported", statusCode: 505 },
  506: { message: "Variant Also Negotiates", statusCode: 506 },
  507: { message: "Insufficient Storage", statusCode: 507 },
  508: { message: "Loop Detected", statusCode: 508 },
  510: { message: "Not Extended", statusCode: 510 },
  511: { message: "Network Authentication Required", statusCode: 511 },
};

/**
 * @typedef {Object} AxiosErrorResponse
 * @property {number|string|null} status
 * @property {string|null} code
 * @property {string|null} message
 * @property {any} data
 */

/**
 * Handle successful axios response
 * @param {import('axios').AxiosResponse<any>} response
 * @returns {any}
 */
const handleResponse = (response) => response.data;

/**
 * Handle axios error and always throw uniform error object
 * @param {any} error
 * @throws {AxiosErrorResponse}
 */
const handleError = (error) => {
  const status = error.response?.status ?? errorCodes[error.code]?.statusCode ?? 500;

  const message = error.code && error.message
    ? `${error.code}: ${error.message}`
    : error.message ?? errorCodes[error.code]?.message ?? "Unknown error";

  const errorObj = {
    status,
    code: error.code || null,
    message,
    data: error.response?.data || "No response received",
  };

  logger.error(`Error - ${JSON.stringify(errorObj, null, 2)}`);

  if (errorObj.status === 400) {
    throw new BadRequestError(errorObj.message, errorObj.data);
  } else if (errorObj.status === 401) {
    throw new UnauthorizedError(errorObj.message);
  } // Add more mappings...

  // Default: Throw generic CustomError
  throw new CustomError(
    errorObj.message,
    errorObj.status || 500,
    errorObj.data
  );
};

/**
 * Create Axios instance with baseURL
 * @param {string} baseURL
 * @returns {import('axios').AxiosInstance}
 */
const createAxiosInstance = (baseURL) =>
  axios.create({
    baseURL,
    timeout: 10000,
    headers: {
      "Content-Type": "application/json",
      "X-Requester-Id": client?.client_id,
    },
  });

const clientInstanceAPI = createAxiosInstance(client.url);

/**
 * Wrapper for axios request with standardized response/error handling
 * @param {import('axios').AxiosRequestConfig} config
 * @returns {Promise<any>}
 * @throws {AxiosErrorResponse}
 */
export const clientAPI = async (config) =>
  clientInstanceAPI(config).then(handleResponse).catch(handleError);

/**
 * Generic axios request wrapper
 * @param {import('axios').AxiosRequestConfig} config
 * @returns {Promise<any>}
 */
export const request = async (config) =>
  axios(config).then(handleResponse).catch(handleError);
