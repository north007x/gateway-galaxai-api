// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

import { Router } from "express";

import { createVirtualAccount } from "./dva.ctrl.js";
import { validate } from "../../middleware/validate.js";
import { CreateVirtualAccountSchema } from "./dva.schema.js";
import { legalConsentsVA } from "../../middleware/legalConsents.js";

const router = Router();

router.post(
  "/",
  validate({ body: CreateVirtualAccountSchema }),
  // legalConsentsVA,
  createVirtualAccount
);

export default router;
