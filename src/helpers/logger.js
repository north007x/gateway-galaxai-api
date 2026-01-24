// @ts-check
import pino from "pino";

import { server } from "../config/env.js";
import { serializeError } from "../utils/serialize-error.js";

const isDev = server.env !== "production";

export const logger = pino({
  level: server.log_level ?? "info",

  base: {
    service: "gateway-galaxai-api",
    env: server.env,
  },

  serializers: {
    err: serializeError,
    req: pino.stdSerializers.req,
    res: pino.stdSerializers.res,
  },

  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      "req.body.password",
      "*.cvv",
      "*.cardToken",
    ],
    remove: true,
  },

  ...(isDev && {
    transport: {
      target: "pino-pretty",
      options: {
        colorize: true,
        translateTime: "yyyy/mm/dd HH:MM:ss.l",
        ignore: "pid,hostname,namespace,service,env,port",
        messageFormat: "[{namespace}] {msg}",
      },
    },
  }),

  formatters: {
    level: (label) => ({ level: label.toUpperCase() }),
    bindings: (bindings) => bindings,
  },

  timestamp: pino.stdTimeFunctions.isoTime,
});

export const createLogger = (namespace = "app") => logger.child({ namespace });
