// @ts-check

/**
 * @type {{
 *   full?: string[];
 *   partial?: string[];
 * }}
 */
export const MASK_RULES = {
  full: ["signature"],
  partial: [
    "data.virtualAccountNumber",
    "data.depositId",
    "data.partnerVirtualAccountReference",
  ],
};

/**
 * @param {unknown} value
 * @param {number} [visible=4]
 * @returns {unknown}
 */
const maskValue = (value, visible = 4) => {
  if (typeof value !== "string") return value;
  if (value.length <= visible) return "*".repeat(value.length);

  return "*".repeat(value.length - visible) + value.slice(-visible);
};

/**
 * @param {Record<string, any>} obj
 * @param {string} path
 * @param {(value: any) => any} transform
 */
const setDeep = (obj, path, transform) => {
  const keys = path.split(".");
  const last = keys.pop();

  let ref = obj;
  for (const key of keys) {
    if (ref?.[key] == null) return;
    ref = ref[key];
  }

  if (ref && last && Object.prototype.hasOwnProperty.call(ref, last)) {
    ref[last] = transform(ref[last]);
  }
};

/**
 * @param {unknown} payload
 * @param {{
 *   full?: string[];
 *   partial?: string[];
 * }} rules
 *
 * @returns {unknown}
 */
export const maskPayload = (payload, rules) => {
  if (payload === null || typeof payload !== "object") {
    return payload;
  }

  /** @type {Record<string, any>} */
  const cloned = JSON.parse(JSON.stringify(payload));

  rules.full?.forEach((path) => {
    setDeep(cloned, path, () => "***MASKED***");
  });

  rules.partial?.forEach((path) => {
    setDeep(cloned, path, (v) => maskValue(v));
  });

  return cloned;
};

/**
 * @param {unknown} payload
 * @returns {unknown}
 */
export const logPayload = (payload) => maskPayload(payload, MASK_RULES);
