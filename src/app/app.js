// @ts-check
import express, { json, urlencoded, text } from "express";

import {
  globalErrorHandler,
  handleNotFound,
} from "./errors/global-error-handler.js";
import { httpLogger } from "./middlewares/logger.js";
import { securityMiddleware } from "./middlewares/security.js";
import { requestId } from "./middlewares/requestId.js";
import { createHealthRouter } from "./health/health.route.js";

/**
 * @returns {express.Application} The configured Express application instance.
 */
const configureApp = () => {
  const app = express();

  app.use(requestId);

  app.use(json({ limit: "10kb" }));
  app.use(urlencoded({ extended: true }));
  app.use(text({ type: "text/plain" }));

  app.use(...securityMiddleware);
  app.use(httpLogger);

  app.get("/", (req, res) => {
    res.status(200).json({ ok: 1, message: "Welcome to the API!" });
  });

  app.use("/health", createHealthRouter());

  app.use(handleNotFound);
  app.use(globalErrorHandler);

  return app;
};

export default configureApp;
