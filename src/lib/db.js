// @ts-check
import { MongoClient } from "mongodb";
import { mongo } from "../config/env.js";
import { createLogger } from "../helpers/logger.js";

const logger = createLogger("DATABASE");

if (!mongo?.uri || !mongo?.db) {
  throw new Error("MongoDB connection is missing in the configuration.");
}

/** @type {MongoClient} */
const client = new MongoClient(mongo.uri);

logger.info("MongoDB: Retrying connection");
await client.connect();
logger.info("MongoDB: Connected successfully");

/** @type {import("mongodb").Db} */
const db = client.db(mongo.db);

export default db;
