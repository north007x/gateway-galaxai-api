// @ts-check
import { server } from "../config/env.js";

/**
 * @export
 * @param {Error} err 
 * @returns {*} 
 */
export function serializeError(err) {
  if (server.env === "production") {
    if (err instanceof Error) {
      return {
        type: err.name,
        message: err.message,
      };
    }
    return err;
  }

  return err;
}
