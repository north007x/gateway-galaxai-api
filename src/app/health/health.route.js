// @ts-check

import { Router } from "express";
import { healthCheck } from "./health.ctrl.js";

/**
 * @returns {import("express").Router}
 */
export const createHealthRouter = () => {
  const router = Router();

  router.get("/", healthCheck);

  return router;
};
