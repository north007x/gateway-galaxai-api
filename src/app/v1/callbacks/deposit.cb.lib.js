// @ts-check

import { createLogger } from "../../../helpers/logger.js";
import { Errors } from "../../errors/global-error-handler.js";
import { getDepositAPI } from "../../../clients/deposit.service.js";
import {
  findOneCollections,
  upsertCollections,
} from "../../../models/collections.model.js";
import { paymentAddressMapper } from "./va.cb.lib.js";
import { logMessage } from "../../../utils/logs.js";
import { findOneDVA } from "../../../models/dva.model.js";

const logger = createLogger("lib:deposit");

/**
 * @typedef {import('./callbacks.schema.js').DepositStatusUpdateCallback} DepositStatusUpdateCallback
 * @typedef {import('../../../models/collections.model.js').CollectionsDocument} CollectionsDocument
 * @typedef {import('../../../clients/deposit.service.js').ApiDepositResponse} ApiDepositResponse
 * @typedef {import('../../../models/dva.model.js').DVADocument} DVADocument
 */

/**
 * @param {DepositStatusUpdateCallback} payload
 * @returns {Promise<CollectionsDocument | { status: string }>}
 */
export const initDepositStatusUpdate = async (payload) => {
  logger.info("initDepositStatusUpdate: " + payload);

  const {
    notificationType,
    notificationId,
    data: {
      depositId,
      virtualAccountNumber,
      status,
      partnerVirtualAccountReference,
    },
  } = payload;

  if (!["PREPARATION_REQUIRED", "DEPOSITED", "AVAILABLE"].includes(status)) {
    if (["COMPLIANCE_REVIEW"].includes(status)) {
      logger.trace(`${virtualAccountNumber}(${depositId}): ` + status);
      return { status };
    }
    if (
      [
        "FROZEN",
        "WITHDRAWAL_IN_REVIEW",
        "WITHDRAWAL_COMPLETED",
        "REFUND_PENDING",
        "REFUND_FUNDING_NEEDED",
        "REFUND_READY",
        "REFUND_IN_PROGRESS",
        "REFUND_FAILED",
        "REFUNDED",
      ].includes(status)
    ) {
      logger.warn(`${virtualAccountNumber}(${depositId}): ` + status);
      return { status };
    }
  }

  const deposit = await getDepositAPI({ depositId });

  const va = await findOneDVA({
    virtualAccountNumber,
    partnerVirtualAccountReference,
  });

  const tData = transformCollectionData(va, payload, deposit);

  const logs = logMessage(notificationType, notificationId, {
    payload,
  });

  if (
    await findOneCollections({
      gatewayRefId: depositId,
      gatewayPartner: "Galaxia",
      currencyIsoCode: "KRW",
      depositStatus: "AVAILABLE",
    })
  )
    return { status };

  const result = await upsertCollections(
    { gatewayRefId: depositId, gatewayPartner: "Galaxia" },
    tData,
    logs,
  );

  if (!result) throw Errors.internal();

  return result;
};

/**
 * @param {DVADocument | null} va
 * @param {DepositStatusUpdateCallback} callback
 * @param {ApiDepositResponse} deposit
 * @returns {CollectionsDocument}
 */
export const transformCollectionData = (va, callback, deposit) => {
  const { data } = callback;
  const { data: transaction } = deposit;

  const virtualAccountType = va?.virtualAccountType || "";

  return {
    payerName: transaction.memo || data.memo || va?.senderAccountName || "",
    billPaymentRef1: data.depositId,
    billPaymentRef2:
      transaction.partnerVirtualAccountReference ||
      data.partnerVirtualAccountReference,
    virtualAccountNo: transaction.virtualAccountNumber,
    amount: data.depositAmount.toString(),
    currencyIsoCode: "KRW",
    countryCode: "KR",
    gatewayRefId: data.depositId,
    payerAccountNumber: va?.senderAccountNumber || "",
    payerBankAccount: va?.senderBankCode || "",
    corpID: va?.corpId || "UNKNOWN",
    collector: "Galaxia",
    paymentType: "payin",
    payinMethod: "SVA",
    paymentStatus: ["DEPOSITED", "AVAILABLE"].includes(transaction.status)
      ? "COLLECTED"
      : "PENDING",
    senderName: data.memo,
    gatewayPartner: "Galaxia",
    gatewayMethod: "SVA",
    gatewayType: "BANK_TRANSFER",
    paymentAddress: paymentAddressMapper({ virtualAccountType }),
    transactionType: "BANK_TRANSFER",
    reportStatus: "NOT_REQUIRED",
    payerNote: transaction.memo || data.memo,
    virtualAccountHolderName: transaction.depositingBank || data.depositingBank,
    legalAcceptedDate: va?.legalAcceptedDate,
    rawData: { va, callback, deposit },
    ...(data.status == "AVAILABLE" && { availabledDate: new Date() }),
    depositStatus: data.status,
  };
};
