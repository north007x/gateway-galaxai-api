// @ts-check

import { Router } from "express";

import callbackRoute from "./callbacks/callback.route.js";
import dvaRoute from "./dva/dva.route.js";
import payoutRoute from "./payout/payout.route.js";

/**
 * @returns {import("express").Router}
 */
export const createV1Router = () => {
  const router = Router();

  /**
   * Root endpoint handler.
   * @param {Response} res - Express response object.
   * @returns {void} Responds with a welcome message.
   */

  router.use("/callbacks", callbackRoute);
  router.use("/dva", dvaRoute);
  router.use("/payout", payoutRoute);

  return router;
};
