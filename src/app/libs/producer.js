// @ts-check

import amqplib from "amqplib";
import { ObjectId } from "mongodb";

import { mq } from "../config/env.js";
import createDebugger from "../helpers/debug.js";
import { updateOneCollections } from "../models/collections.model.js";

const RABBIT_MQ_URI = mq.uri || false;
const RABBIT_MQ_EXCHANGE = mq.exchange;

const logger = createDebugger("lib:producer");

/**
 * @typedef {import("amqplib").Connection} RabbitConnection
 * @typedef {import("amqplib").Channel} RabbitChannel
 */

/**
 * Close RabbitMQ channel and connection.
 * @param {RabbitConnection} conn - The active RabbitMQ connection.
 * @param {RabbitChannel} ch - The channel to close.
 * @returns {Promise<void>}
 */
const disConnected = async (conn, ch) => {
  await ch.close();
  // @ts-ignore
  await conn.close();
  logger.trace("lib:producer", "RabbitMQ: Disconnected...");
};

/**
 * Establish connection and channel to RabbitMQ.
 * @returns {Promise<{ conn: RabbitConnection, ch: RabbitChannel } | false>}
 */
const connectionRabbitMQ = async () => {
  try {
    if (!RABBIT_MQ_URI) return false;

    const conn = await amqplib.connect(RABBIT_MQ_URI);
    const ch = await conn.createChannel();
    logger.trace("lib:producer", "RabbitMQ: Connected...");
    // @ts-ignore
    return { conn, ch };
  } catch (err) {
    logger.error("lib:producer", err);
    return false;
  }
};

/**
 * Update a document in the Collection after a message is queued.
 * @param {{ _id: ObjectId }} args
 * @returns {Promise<boolean | Record<string, never>>}
 */
const updateQueue = async ({ _id }) => {
  try {
    await updateOneCollections(
      { _id: new ObjectId(_id) },
      { payinNotificationQueue: true, updatedTimestamp: new Date() }
    );
    return true;
  } catch (error) {
    logger.error("lib:producer", error);
    return {};
  }
};

/**
 * @param {{ _id: ObjectId}} args
 * @returns {Promise<unknown>}
 */
const producer = async (args) => {
  if (!args) return false;
  const connResult = await connectionRabbitMQ();
  if (!connResult) return;

  const { conn, ch } = connResult;

  try {
    const msg = JSON.stringify({
      _id: args?._id?.toString(),
    });

    const published = await ch.publish(
      RABBIT_MQ_EXCHANGE,
      "",
      Buffer.from(msg),
      { persistent: true }
    );

    if (published) {
      logger.trace("lib:producer", " [x] Sent msg: %s", msg);
      if (await updateQueue(args)) {
        logger.trace("lib:producer", " [x] Queuing %s", msg, ", true");
      }
    } else {
      logger.error("lib:producer", " [x] Cannot send msg: %s", msg);
    }
  } catch (error) {
    logger.error("lib:producer", error);
  } finally {
    await disConnected(conn, ch);
    return args;
  }
};

/**
 * @param {{ _id: ObjectId, payinNotificationQueue: boolean }} args
 * @returns {any}
 */
export default (args) => {
  logger.trace("lib:producer", `RABBIT_MQ_EXCHANGE: ${RABBIT_MQ_EXCHANGE}`);
  if (RABBIT_MQ_URI && RABBIT_MQ_EXCHANGE && !args?.payinNotificationQueue)
    return producer(args);

  logger.trace(
    "lib:producer",
    `RABBIT_MQ_URI && RABBIT_MQ_EXCHANGE don't exist!`
  );
};
