// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

import { Router } from "express";

import { createVirtualAccount } from "./dva.ctrl.js";
import { validate } from "../../middlewares/validate.js";
import { CreateVirtualAccountSchema } from "./dva.schema.js";

const router = Router();

router.post(
  "/",
  validate({ body: CreateVirtualAccountSchema }),
  createVirtualAccount,
);

export default router;
