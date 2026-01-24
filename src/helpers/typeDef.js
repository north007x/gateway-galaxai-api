import { z } from "zod";

/** @typedef {z.infer<typeof DateString>} DateString */
export const DateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");

/** @typedef {z.infer<typeof UpperCaseAlphaNumUnderscore>} UpperCaseAlphaNumUnderscore */
export const UpperCaseAlphaNumUnderscore = z
  .string()
  .regex(
    /^[A-Z0-9_]+$/,
    "must contain only capital letters, numbers, and underscores"
  );

/**
 * @typedef {z.infer<typeof NumericString>} NumericString
 */
export const NumericString = z
  .string()
  .regex(/^[0-9]+$/, "must contain only numeric characters");
