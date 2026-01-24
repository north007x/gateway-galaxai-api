// @ts-check
import configureApp from "./app.js";
import { server } from "../config/env.js";
import { createLogger } from "../helpers/logger.js";

const logger = createLogger("SERVER");

const DEFAULT_PORT = 3000;

const app = configureApp();
const serverPort = server.port || DEFAULT_PORT;

app.listen(serverPort, () => {
  logger.info({ port: serverPort }, "Server started");
});
