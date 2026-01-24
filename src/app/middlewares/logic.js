// @ts-check

/**
 * @typedef {import('express').Request} Request
 * @typedef {import('express').Response} Response
 * @typedef {import('express').NextFunction} NextFunction
 * @typedef {import('express').RequestHandler} RequestHandler
 */

/**
 * @template T
 * @param {(req: Request, res: Response, next: NextFunction) => Promise<T>} fn
 * @returns {RequestHandler}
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
  /** @type {Request & { id?: string }} */
  const req = res.req;

  res.status(status).json({
    success: status < 400,
    message,
    ...(data !== undefined && data !== null && { data }),
    ...(error && { error }),
    traceId: req?.id,
  });
};
