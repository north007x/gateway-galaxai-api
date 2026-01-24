// @ts-check

import { Router } from "express";

import callbackRoute from './callback.route.js';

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

  return router;
};
