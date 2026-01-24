// @ts-check

/**
 * @template T
 * @param {(req: import("express").Request, res: import("express").Response, next: import("express").NextFunction) => Promise<T>} fn
 * @returns {import("express").RequestHandler}
 */
export const effect = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * @template T
 * @param {import("express").Response} res
 * @param {number} status
 * @param {T} data
 * @param {string} [message="OK"]
 * @param {{ code?: string, message?: string }} [error]
 * @returns {void}
 */
export const sendRes = (res, status, data, message = "OK", error) => {
  res.status(status).json({
    success: status < 400,
    message,
    ...(data !== undefined && { data }),
    ...(error && { error }),
    // traceId: res.req?.id,
  });
};
