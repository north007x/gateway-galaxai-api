// @ts-check
import "dotenv/config";
import { z, ZodError } from "zod";

/**
 * @typedef {Object} Env
 * @property {string} NODE_ENV - The current environment (development, production, test).
 * @property {string} LOG_LEVEL - The current logging level (development, production, test).
 * @property {number} PORT - The port number for the server.
 * @property {string} JWT_SECRET - The JWT secret for authentication wuth the server
 * @property {string} MONGO_URI - The connection URL for MongoDB.
 * @property {string} DB_NAME - The name of the MongoDB database.
 * @property {string} CLIENT_API_URL - The base URL for the external client API.
 * @property {string} CLIENT_ID - The client ID for authentication with the external client API.
 * @property {string} CLIENT_SECRET - The client secret for authentication with the external client API.
 */

/**
 * @constant
 * @type {z.ZodSchema<Env>}
 */
const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test", "development-local"], {
      message: "NODE_ENV must be 'development', 'production', or 'test'",
    })
    .default("development"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"], {
      message:
        "NODE_ENV must be 'fata', 'error', 'warn', 'info', 'debug' or 'trace'",
    })
    .default("info"),
  PORT: z
    .string()
    .regex(/^\d+$/, "PORT must be a string containing only digits")
    .default("3000")
    .transform(Number)
    .refine(
      (port) => port > 0 && port < 65536,
      "PORT must be a valid port number (1-65535)",
    ),
  JWT_SECRET: z.string().min(1, "JWT_SECRET cannot be empty"),
  MONGO_URI: z.url(
    "MONGO_URI must be a valid URL, e.g., 'mongodb://localhost:27017'",
  ),
  DB_NAME: z.string().min(1, "DB_NAME cannot be empty"),
  CLIENT_API_URL: z.url("CLIENT_API_URL must be a valid URL"),
  CLIENT_ID: z.string().min(1, "CLIENT_ID cannot be empty"),
  CLIENT_SECRET: z.string().min(1, "CLIENT_SECRET cannot be empty"),
});

/**
 * @param {typeof process.env} processEnv
 * @returns {Env}
 * @throws {Error}
 */
const validateEnvironment = (processEnv) => {
  try {
    return envSchema.parse(processEnv);
  } catch (error) {
    if (error instanceof ZodError) {
      const messages = error.issues
        .map((issue) => `  ${issue.path.join(".")}: ${issue.message}`)
        .join("\n");
      throw new Error(`Invalid environment variables:\n${messages}`);
    }
    throw new Error(
      `An unexpected error occurred during environment validation: ${error}`,
    );
  }
};

/**
 * @typedef {Object} Config
 * @property {{ env: string, log_level: string, port: number, secret: string }} server
 * @property {{ uri: string, db: string }} mongo
 * @property {{ url: string, client_id: string, client_secret: string }} client
 */

/**
 * @function
 * @returns {Config}
 */
const loadConfig = () => {
  try {
    const env = validateEnvironment(process.env);

    /**
     * Server configuration object.
     * @type {{ env: string, log_level: string, port: number, secret: string }}
     */
    const server = Object.freeze({
      env: env.NODE_ENV,
      log_level: env.LOG_LEVEL,
      port: env.PORT,
      secret: env.JWT_SECRET,
    });

    /**
     * MongoDB configuration object.
     * @type {{ uri: string, db: string }}
     */
    const mongo = Object.freeze({
      uri: env.MONGO_URI,
      db: env.DB_NAME,
    });

    /**
     * Client configuration object.
     * @type {{ url: string, client_id: string, client_secret: string }}
     */
    const client = Object.freeze({
      url: env.CLIENT_API_URL,
      client_id: env.CLIENT_ID,
      client_secret: env.CLIENT_SECRET,
    });

    return { server, mongo, client };
  } catch (error) {
    console.error(`Configuration Error: ${error}`);
    process.exit(1);
  }
};

const { server, mongo, client } = loadConfig();

export { server, mongo, client };
