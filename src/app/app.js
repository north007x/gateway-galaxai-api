// @ts-check
import express, { json, urlencoded, text } from "express";

import { securityMiddleware } from "./middlewares/security.js";

import { API_PREFIX } from "../config/constants.js";
// import { errorHandler } from "./middleware/errorHandler.js";
// import apiRouter from "./routes/index.js";

/**
 * @returns {express.Application} The configured Express application instance.
 */
const configureApp = () => {
  const app = express();

  app.use(json({ limit: "10kb" }));
  app.use(urlencoded({ extended: true }));
  app.use(text({ type: "text/plain" }));

  app.use(...securityMiddleware);

  app.get("/", (req, res) => {
    res.status(200).json({ ok: 1, message: "Welcome to the API!" });
  });

  // app.use(customRequestLogger);
  // app.use(morgan("dev", { skip: shouldSkipMorganLog }));

  // app.use(API_PREFIX, apiRouter);

  // app.use(errorHandler);

  return app;
};

export default configureApp;
