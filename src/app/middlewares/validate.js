// middleware/validate.js
// @ts-check
import { ZodError } from "zod";

/**
 * Middleware factory for validating request data using Zod.
 * @param {Object} schema
 * @param {import('zod').ZodSchema<any>=} schema.params - Optional params schema
 * @param {import('zod').ZodSchema<any>=} schema.query - Optional query schema
 * @param {import('zod').ZodSchema<any>=} schema.body - Optional body schema
 * @returns {import('express').RequestHandler}
 */
export const validate = (schema) => (req, res, next) => {
  try {
    if (schema.params) req.params = schema.params.parse(req.params);
    if (schema.query) req.query = schema.query.parse(req.query);
    if (schema.body) req.body = schema.body.parse(req.body);
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      return res.status(400).json({
        message: "Validation Error",
        errors: err.issues.map((e) => ({
          path: e.path.join("."),
          message: e.message,
        })),
      });
    }
    next(err);
  }
};
