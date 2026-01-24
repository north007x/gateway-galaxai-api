// @ts-check
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";

import { client } from "../config/env.js";
import { createLogger } from "../helpers/logger.js";

const logger = createLogger("api:signature");

/**
 * @typedef {'GET' | 'POST'} RequestMethod
 */

/**
 * @param {Record<string, any>} data - Request body or query params
 * @param {RequestMethod} [method="POST"]
 * @returns {{ nonce: string, body: string, signature: string }}
 */
export function signRequest(data, method = "POST") {
  const partnerCode = client?.client_id;
  const secret = client?.client_secret;

  if (!partnerCode || !secret) {
    throw new Error("Client configuration is missing or invalid");
  }

  const nonce = uuidv4();

  const body =
    method === "GET"
      ? Object.entries(data)
          .map(([k, v]) => `${k}=${v}`)
          .join("&")
      : JSON.stringify(data);

  const signature = crypto
    .createHmac("sha256", secret)
    .update(partnerCode + secret + nonce + body, "utf-8")
    .digest("hex");

  return { nonce, body, signature };
}

/**
 * @param {Object} data - The callback data object
 * @param {string} data.notificationType - The type of notification
 * @param {string} data.notificationId - The notification ID
 * @param {string} data.creationTimestamp - The creation timestamp
 * @param {string} data.signature - The signature to verify
 * @returns {boolean} True if the signature is valid, false otherwise
 */
export function verifyCallbacksSignature(data) {
  logger.trace("Signature: " + JSON.stringify(data));
  const { notificationType, notificationId, creationTimestamp, signature } =
    data;
  const secret = client?.client_secret;

  if (!client || !secret) {
    throw new Error("Client configuration is missing or invalid.");
  }

  if (!notificationType || !notificationId || !creationTimestamp) {
    throw new Error("Invalid input parameters.");
  }

  if (!signature) {
    throw new Error("Signature is required.");
  }

  const computedSignature = crypto
    .createHmac("sha256", secret)
    .update(notificationType + notificationId + creationTimestamp, "utf-8")
    .digest("hex");

  return computedSignature === signature;
}
