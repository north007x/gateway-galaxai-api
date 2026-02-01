import { z } from "zod";
import { ObjectId } from "mongodb";

/**
 * @typedef {z.infer<typeof SubmitPayoutSchema>} SubmitPayout
 */
export const SubmitPayoutSchema = z.object({
  _id: z
    .string()
    .refine((val) => ObjectId.isValid(val), {
      message:
        "Invalid input: expected a MongoDB ObjectId string (24 hex chars)",
    })
    .transform((val) => new ObjectId(val)),
});
