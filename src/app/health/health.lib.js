// @ts-check

/**
 * @typedef {import("mongodb").Db} Db
 */

/**
 * @param {Db} db
 * @returns {Promise<boolean>}
 */
export const checkDatabase = async (db) => {
  try {
    const result = await db.admin().ping();
    return result?.ok === 1;
  } catch {
    return false;
  }
};
