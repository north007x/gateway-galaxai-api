// @ts-check
import express, { json, urlencoded, text } from "express";

import { securityMiddleware } from "./middlewares/security.js";

import {
  Errors,
  globalErrorHandler,
  handleNotFound,
} from "./errors/global-error-handler.js";
import { requestId } from "./middlewares/requestId.js";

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

  app.get("/", (req, res) => {
    res.status(200).json({ ok: 1, message: "Welcome to the API!" });
  });

  app.use(handleNotFound);
  app.use(globalErrorHandler);

  return app;
};

export default configureApp;
