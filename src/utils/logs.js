// @ts-check
/**
 * @typedef {Object} LogMessage
 * @property {string} message - Description of the log.
 * @property {Date} timestamp - When it occurred.
 * @property {string} createdBy - Who created it.
 * @property {Record<string, any>} [extra] - Optional extra fields.
 */

/** * Create log entries.
 * @param {string | Partial<LogMessage>[]} messageOrLogs - A single message or array of log objects.
 * @param {string} [createdBy] - Required if first parameter is a string.
 * @param {Record<string, any>} [extraFields={}] - Additional fields to merge.
 * @returns {LogMessage[]} Array of log entries. */

export function logMessage(messageOrLogs, createdBy = "n/a", extraFields = {}) {
  const now = new Date();
  if (Array.isArray(messageOrLogs)) {
    return messageOrLogs.map((log) => ({
      timestamp: now,
      message: log.message ?? "",
      createdBy: log.createdBy ?? "",
      ...log,
      ...extraFields,
    }));
  }
  return [
    { message: messageOrLogs, createdBy, timestamp: now, ...extraFields },
  ];
}
