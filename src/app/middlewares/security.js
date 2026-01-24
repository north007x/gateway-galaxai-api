import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import hpp from "hpp";

export const securityMiddleware = [
  helmet(), // Secure HTTP headers
  hpp(), // Prevent HTTP Parameter Pollution
  cors({ origin: "*" }), // Configure based on your frontend domain
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per window
    message: { success: false, message: "Too many requests, try again later." },
  }),
];

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

/**
 * Express middleware to set 'Cache-Control: no-store' header.
 * @param {Request} req - The Express request object.
 * @param {Response} res - The Express response object.
 * @param {NextFunction} next - The Express next middleware function.
 * @returns {void}
 */
export const setNoCache = (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};
