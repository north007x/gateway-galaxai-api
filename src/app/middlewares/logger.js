// @ts-check
import pinoHttp from "pino-http";
import { randomUUID } from "node:crypto"; // Native, faster, no dependencies

import { logger } from "../../helpers/logger.js";
import { maskPayload, MASK_RULES } from "../../utils/mask.js";

const IGNORED_PATHS = [
  /^\/$/, // API Root
  // /\/health/, // Liveness probes
  /^\/livez/, // K8s Liveness
  /^\/readyz/, // K8s Readiness
  /^\/favicon\.ico/, // Browser noise
  /\/docs/, // Swagger Static Assets
  /\.(css|js|map|png)$/, // Frontend Assets
];

export const httpLogger = pinoHttp({
  logger,
  // 1. Pro Tracing: Use headers or native UUID
  genReqId: (req) => req.headers["x-request-id"] || randomUUID(),

  // 2. CRITICAL FIX: Higher severity MUST be checked first
  customLogLevel: (req, res, err) => {
    if (res.statusCode >= 500 || err) return "error"; // Severe: Log as RED
    if (res.statusCode === 404) return "silent"; // Noise: Ignore Bots/404s
    if (res.statusCode >= 400) return "warn"; // Input: Log as YELLOW
    return "info"; // Success: Log as GREEN
  },

  serializers: {
    req: (req) => ({
      id: req.id,
      method: req.method,
      url: req.url,
      // PRO: Handle Proxy IP (Load Balancers/Nginx/Cloudflare)
      ip:
        typeof req.headers["x-forwarded-for"] === "string"
          ? req.headers["x-forwarded-for"].split(",")[0].trim()
          : req.remoteAddress,
      userAgent: req.headers["user-agent"], // Vital for forensic dispute resolution
    }),
    res: (res) => ({
      status: res.statusCode,
      // Maps the business error code we attached in logic.ts (res.err = err)
      code: res.raw.err?.code,
    }),
    // PRO SERIALIZER: Don't leak stack traces in prod if they exist
    err: (err) => ({
      type: err.name,
      msg: err.message,
      stack: process.env.NODE_ENV !== "production" ? err.stack : "REDACTED",
    }),
  },

  autoLogging: {
    ignore: (req) => {
      // PRO: Always use originalUrl to catch prefixes correctly
      const url = req.url || "";
      const noise = IGNORED_PATHS;
      return noise.some((pattern) => pattern.test(url));
    },
  },

  customSuccessMessage: (req, res) => {
    const s = res.statusCode;

    if (s >= 500) return `SERVER: ${req.method} ${req.url} [${s}]`;
    if (s >= 400) return `CLIENT: ${req.method} ${req.url} [${s}]`;

    return `SUCCESS: ${req.method} ${req.url} [${s}]`;
  },

  customErrorMessage: (req, res, err) =>
    `FAILED: ${req.method} ${req.url} - ${err.message}`,
});

/**
 * Log payload safely with masking
 *
 * @param {import("pino").Logger} logger
 * @param {unknown} payload
 * @param {string} message
 */
export const logMaskedPayload = (logger, payload, message) => {
  logger.info(
    {
      payload: maskPayload(payload, MASK_RULES),
    },
    message,
  );
};
