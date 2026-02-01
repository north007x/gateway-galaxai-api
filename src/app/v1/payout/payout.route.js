// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

import { Router } from "express";

import { submitPayout, syncPayout, submitAllPayout, syncAllPayout } from "./payout.ctrl.js";
import { validate } from "../../middlewares/validate.js";
import { SubmitPayoutSchema } from "./payout.schema.js";

const router = Router();

router.post("/submit", validate({ body: SubmitPayoutSchema }), submitPayout);

router.get("/sync", validate({ body: SubmitPayoutSchema }), syncPayout);

router.post("/submitAll", submitAllPayout);

router.get("/syncAll", syncAllPayout);

export default router;
