// @ts-check

import { Router } from "express";

import { sendRes } from "../../middlewares/logic.js";
import { verifyPayload } from "../../middlewares/verifyPayload.js";
import callbacksController from "./callbacks.ctrl.js";

const router = Router();

router.get("/callbacks", (_, res) => sendRes(res, 200, { ok: 1 }));
router.post("/", verifyPayload, callbacksController);

export default router;
