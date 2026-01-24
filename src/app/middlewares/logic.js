// @ts-check

/**
 * @typedef {import('express').Request & { id?: string }} RequestWithId
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 */

/**
 * @template T
 * @param {(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) => Promise<T>} fn
 * @returns {import("express").RequestHandler}
 */
export const effect = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Standard API response sender
 *
 * @template T
 * @param {Response} res
 * @param {number} status
 * @param {T | null | undefined} data
 * @param {string} [message="OK"]
 * @param {{ code?: string, message?: string }} [error]
 */
export const sendRes = (res, status, data, message = "OK", error) => {
  /** @type {RequestWithId | undefined} */
  const req = res.req;

  res.status(status).json({
    success: status < 400,
    message,
    ...(data !== undefined && data !== null && { data }),
    ...(error && { error }),
    traceId: req?.id,
  });
};
