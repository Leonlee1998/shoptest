import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { env } from "@/utils/env";
import { ShipmentStatus, ShippingMethod } from "@prisma/client";
import { ecpayCheckMac, ecpayDateString, verifyEcpayMac } from "@/utils/ecpay";

// ── Custom error ──────────────────────────────────────────────────────────────

export class LogisticsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LogisticsError";
  }
}

// ── Internal helpers ──────────────────────────────────────────────────────────

function ecpayBase(): string {
  return env.ECPAY_ENV === "production"
    ? "https://logistics.ecpay.com.tw"
    : "https://logistics-stage.ecpay.com.tw";
}

function requireEcpayConfig() {
  if (!env.ECPAY_MERCHANT_ID || !env.ECPAY_HASH_KEY || !env.ECPAY_HASH_IV) {
    throw new LogisticsError("ECPay 尚未設定（請確認 ECPAY_MERCHANT_ID / HASH_KEY / HASH_IV）。");
  }
  return {
    merchantId: env.ECPAY_MERCHANT_ID,
    hashKey: env.ECPAY_HASH_KEY,
    hashIV: env.ECPAY_HASH_IV
  };
}

/**
 * Generate a unique internal tracking code.
 * Format: TW + YYYYMMDD + 6 hex chars (uppercase)
 */
export function generateTrackingCode(): string {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `TW${date}${rand}`;
}

/**
 * Truncate a UUID to 20 chars for ECPay MerchantTradeNo.
 * ECPay MerchantTradeNo must be ≤ 20 chars, alphanumeric only.
 */
function toEcpayTradeNo(id: string): string {
  return id.replace(/-/g, "").slice(0, 20);
}

// ── Map ECPay logistics status code → ShipmentStatus ─────────────────────────

const ECPAY_CVS_STATUS_MAP: Record<string, ShipmentStatus> = {
  "300": ShipmentStatus.PROCESSING,
  "3018": ShipmentStatus.IN_TRANSIT,
  "3022": ShipmentStatus.IN_TRANSIT,
  "3032": ShipmentStatus.AT_STORE,
  "3060": ShipmentStatus.AT_STORE,
  "3069": ShipmentStatus.DELIVERED,
  "3100": ShipmentStatus.RETURNED,
  "3150": ShipmentStatus.RETURNED
};

const ECPAY_HOME_STATUS_MAP: Record<string, ShipmentStatus> = {
  "300": ShipmentStatus.PROCESSING,
  "1001": ShipmentStatus.IN_TRANSIT,
  "3003": ShipmentStatus.IN_TRANSIT,
  "3010": ShipmentStatus.IN_TRANSIT,
  "3020": ShipmentStatus.DELIVERED,
  "3040": ShipmentStatus.FAILED,
  "3041": ShipmentStatus.RETURNED
};

// ═══════════════════════════════════════════════════════════════════════════════
// STORE SELECTOR
// ═══════════════════════════════════════════════════════════════════════════════

export interface StoreSelectorOptions {
  method: "SEVEN_ELEVEN" | "FAMILY_MART";
  /** UUID of the StoreSelection record that ties popup to parent page */
  selectionId: string;
}

/**
 * Build the form URL + params needed to open ECPay's CVS map selector.
 * Returns an object ready to build an auto-submit HTML form.
 */
export function buildStoreSelectorForm(options: StoreSelectorOptions): {
  formUrl: string;
  params: Record<string, string>;
} {
  const { merchantId, hashKey, hashIV } = requireEcpayConfig();

  const logisticsSubType =
    options.method === "SEVEN_ELEVEN" ? "UNIMART" : "FAMI";

  const callbackUrl = `${env.NEXT_PUBLIC_BASE_URL}/api/logistics/stores/callback`;

  const params: Record<string, string> = {
    MerchantID: merchantId,
    MerchantTradeNo: toEcpayTradeNo(options.selectionId),
    LogisticsType: "CVS",
    LogisticsSubType: logisticsSubType,
    IsCollection: "N",
    ServerReplyURL: callbackUrl,
    ExtraData: options.selectionId
  };

  params.CheckMacValue = ecpayCheckMac(params, hashKey, hashIV);

  return {
    formUrl: `${ecpayBase()}/Express/map`,
    params
  };
}

/**
 * Create a pending StoreSelection record (expires in 1 hour).
 */
export async function createStoreSelectionRecord(
  method: "SEVEN_ELEVEN" | "FAMILY_MART"
): Promise<string> {
  const selection = await prisma.storeSelection.create({
    data: {
      method: method as ShippingMethod,
      expiresAt: new Date(Date.now() + 60 * 60 * 1000)
    }
  });
  return selection.id;
}

export interface StoreCallbackParams {
  CVSStoreID?: string;
  CVSStoreName?: string;
  CVSAddress?: string;
  LogisticsSubType?: string;
  ExtraData?: string;
  CheckMacValue?: string;
  [key: string]: string | undefined;
}

/**
 * Process ECPay's server-side POST after user selects a store.
 * Updates the StoreSelection record and marks it completed.
 */
export async function processStoreCallback(
  rawParams: Record<string, string>
): Promise<void> {
  const { merchantId: _mid, hashKey, hashIV } = requireEcpayConfig();

  if (!verifyEcpayMac(rawParams, hashKey, hashIV)) {
    throw new LogisticsError("ECPay 簽章驗證失敗。");
  }

  const selectionId = rawParams.ExtraData;
  if (!selectionId) throw new LogisticsError("缺少 ExtraData (selectionId)。");

  const selection = await prisma.storeSelection.findUnique({
    where: { id: selectionId }
  });
  if (!selection) throw new LogisticsError("StoreSelection 記錄不存在。");
  if (new Date() > selection.expiresAt) {
    throw new LogisticsError("StoreSelection 已過期，請重新選擇門市。");
  }

  await prisma.storeSelection.update({
    where: { id: selectionId },
    data: {
      storeId: rawParams.CVSStoreID ?? null,
      storeName: rawParams.CVSStoreName ?? null,
      storeAddress: rawParams.CVSAddress ?? null,
      completed: true
    }
  });
}

/**
 * Poll for store selection result.
 * Returns null when not yet completed.
 */
export async function getStoreSelection(selectionId: string) {
  const selection = await prisma.storeSelection.findUnique({
    where: { id: selectionId }
  });
  if (!selection) throw new LogisticsError("StoreSelection 記錄不存在。");
  if (new Date() > selection.expiresAt) {
    throw new LogisticsError("StoreSelection 已過期，請重新選擇門市。");
  }
  return selection;
}

// ═══════════════════════════════════════════════════════════════════════════════
// SHIPMENT CREATION
// ═══════════════════════════════════════════════════════════════════════════════

export interface CreateShipmentOptions {
  orderId: string;
  method: ShippingMethod;
  recipientName: string;
  recipientPhone: string;
  /** Required for HOME_DELIVERY */
  deliveryAddress?: string;
  /** Required for CVS methods */
  storeSelectionId?: string;
}

/**
 * Create a shipment, call ECPay to register with the carrier, and persist.
 */
export async function createShipment(options: CreateShipmentOptions) {
  const {
    orderId,
    method,
    recipientName,
    recipientPhone,
    deliveryAddress,
    storeSelectionId
  } = options;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { shipment: true }
  });
  if (!order) throw new LogisticsError("訂單不存在。");
  if (order.shipment) throw new LogisticsError("此訂單已建立出貨記錄。");

  const trackingCode = generateTrackingCode();

  // ── CVS (7-11 / FamilyMart) ───────────────────────────────────────────────
  if (method === ShippingMethod.SEVEN_ELEVEN || method === ShippingMethod.FAMILY_MART) {
    if (!storeSelectionId) {
      throw new LogisticsError("CVS 配送需提供 storeSelectionId。");
    }

    const selection = await prisma.storeSelection.findUnique({
      where: { id: storeSelectionId }
    });
    if (!selection?.completed || !selection.storeId) {
      throw new LogisticsError("門市尚未選擇或選擇已過期，請重新選擇。");
    }

    const ecpayResult = await callEcpayCvsCreate({
      orderId,
      orderNumber: order.orderNumber,
      goodsAmount: order.totalCents,
      currency: order.currency,
      recipientName,
      recipientPhone,
      storeId: selection.storeId,
      method
    });

    const shipment = await prisma.shipment.create({
      data: {
        orderId,
        method,
        status: ShipmentStatus.PROCESSING,
        trackingCode,
        ecpayLogisticsId: ecpayResult.allPayLogisticsId,
        cvsPaymentNo: ecpayResult.cvsPaymentNo,
        cvsValidationNo: ecpayResult.cvsValidationNo,
        bookingNote: ecpayResult.bookingNote,
        recipientName,
        recipientPhone,
        storeId: selection.storeId,
        storeName: selection.storeName,
        storeAddress: selection.storeAddress
      }
    });

    return shipment;
  }

  // ── Home Delivery ─────────────────────────────────────────────────────────
  if (!deliveryAddress) {
    throw new LogisticsError("宅配需提供 deliveryAddress。");
  }

  const ecpayResult = await callEcpayHomeCreate({
    orderId,
    orderNumber: order.orderNumber,
    goodsAmount: order.totalCents,
    currency: order.currency,
    recipientName,
    recipientPhone,
    deliveryAddress
  });

  const shipment = await prisma.shipment.create({
    data: {
      orderId,
      method: ShippingMethod.HOME_DELIVERY,
      status: ShipmentStatus.PROCESSING,
      trackingCode,
      ecpayLogisticsId: ecpayResult.allPayLogisticsId,
      bookingNote: ecpayResult.bookingNote,
      recipientName,
      recipientPhone,
      deliveryAddress
    }
  });

  return shipment;
}

// ── ECPay API calls ──────────────────────────────────────────────────────────

interface EcpayCreateResult {
  allPayLogisticsId?: string;
  bookingNote?: string;
  cvsPaymentNo?: string;
  cvsValidationNo?: string;
}

async function callEcpayCvsCreate(params: {
  orderId: string;
  orderNumber: string;
  goodsAmount: number;
  currency: string;
  recipientName: string;
  recipientPhone: string;
  storeId: string;
  method: ShippingMethod;
}): Promise<EcpayCreateResult> {
  const { merchantId, hashKey, hashIV } = requireEcpayConfig();
  const webhookUrl = `${env.NEXT_PUBLIC_BASE_URL}/api/logistics/webhook`;
  const logisticsSubType = params.method === ShippingMethod.SEVEN_ELEVEN ? "UNIMART" : "FAMI";
  const amount = params.currency.toUpperCase() === "TWD" ? params.goodsAmount : Math.round(params.goodsAmount / 100);

  const body: Record<string, string> = {
    MerchantID: merchantId,
    MerchantTradeNo: toEcpayTradeNo(params.orderId),
    MerchantTradeDate: ecpayDateString(new Date()),
    LogisticsType: "CVS",
    LogisticsSubType: logisticsSubType,
    GoodsAmount: String(amount),
    GoodsName: `訂單 ${params.orderNumber}`,
    SenderName: env.ECPAY_SENDER_NAME ?? "寄件人",
    SenderPhone: env.ECPAY_SENDER_PHONE ?? "",
    ReceiverName: params.recipientName,
    ReceiverCellPhone: params.recipientPhone,
    ReceiverStoreID: params.storeId,
    IsCollection: "N",
    ServerReplyURL: webhookUrl
  };

  body.CheckMacValue = ecpayCheckMac(body, hashKey, hashIV);

  const res = await fetch(`${ecpayBase()}/Express/Create`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString()
  });

  const text = await res.text();
  return parseEcpayResponse(text);
}

async function callEcpayHomeCreate(params: {
  orderId: string;
  orderNumber: string;
  goodsAmount: number;
  currency: string;
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string;
}): Promise<EcpayCreateResult> {
  const { merchantId, hashKey, hashIV } = requireEcpayConfig();
  const webhookUrl = `${env.NEXT_PUBLIC_BASE_URL}/api/logistics/webhook`;
  const amount = params.currency.toUpperCase() === "TWD" ? params.goodsAmount : Math.round(params.goodsAmount / 100);

  const body: Record<string, string> = {
    MerchantID: merchantId,
    MerchantTradeNo: toEcpayTradeNo(params.orderId),
    MerchantTradeDate: ecpayDateString(new Date()),
    LogisticsType: "HOME",
    LogisticsSubType: "TCAT",
    GoodsAmount: String(amount),
    GoodsWeight: "1",
    GoodsName: `訂單 ${params.orderNumber}`,
    SenderName: env.ECPAY_SENDER_NAME ?? "寄件人",
    SenderPhone: env.ECPAY_SENDER_PHONE ?? "",
    SenderZipCode: env.ECPAY_SENDER_ZIPCODE ?? "",
    SenderAddress: env.ECPAY_SENDER_ADDRESS ?? "",
    ReceiverName: params.recipientName,
    ReceiverCellPhone: params.recipientPhone,
    ReceiverAddress: params.deliveryAddress,
    ServerReplyURL: webhookUrl
  };

  body.CheckMacValue = ecpayCheckMac(body, hashKey, hashIV);

  const res = await fetch(`${ecpayBase()}/Express/Create`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString()
  });

  const text = await res.text();
  return parseEcpayResponse(text);
}

function parseEcpayResponse(text: string): EcpayCreateResult {
  const p = Object.fromEntries(new URLSearchParams(text));
  if (p.RtnCode !== "1") {
    throw new LogisticsError(`ECPay 建立出貨失敗：${p.RtnMsg ?? text}`);
  }
  return {
    allPayLogisticsId: p.AllPayLogisticsID,
    bookingNote: p.BookingNote,
    cvsPaymentNo: p.CVSPaymentNo,
    cvsValidationNo: p.CVSValidationNo
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// SHIPMENT RETRIEVAL
// ═══════════════════════════════════════════════════════════════════════════════

export async function getShipmentByOrder(orderId: string) {
  return prisma.shipment.findUnique({ where: { orderId } });
}

export async function getShipmentByTracking(trackingCode: string) {
  return prisma.shipment.findUnique({ where: { trackingCode } });
}

// ═══════════════════════════════════════════════════════════════════════════════
// SHIPMENT UPDATE (admin)
// ═══════════════════════════════════════════════════════════════════════════════

export interface AdminUpdateShipmentOptions {
  status?: ShipmentStatus;
  trackingCode?: string;
  bookingNote?: string;
  shippedAt?: Date;
  arrivedAt?: Date;
  deliveredAt?: Date;
}

export async function adminUpdateShipment(
  shipmentId: string,
  updates: AdminUpdateShipmentOptions
) {
  const existing = await prisma.shipment.findUnique({ where: { id: shipmentId } });
  if (!existing) throw new LogisticsError("出貨記錄不存在。");

  const data: Record<string, unknown> = {};
  if (updates.status !== undefined) data.status = updates.status;
  if (updates.trackingCode !== undefined) data.trackingCode = updates.trackingCode;
  if (updates.bookingNote !== undefined) data.bookingNote = updates.bookingNote;
  if (updates.shippedAt !== undefined) data.shippedAt = updates.shippedAt;
  if (updates.arrivedAt !== undefined) data.arrivedAt = updates.arrivedAt;
  if (updates.deliveredAt !== undefined) data.deliveredAt = updates.deliveredAt;

  return prisma.shipment.update({ where: { id: shipmentId }, data });
}

// ═══════════════════════════════════════════════════════════════════════════════
// LOGISTICS WEBHOOK (ECPay → us)
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Process an ECPay logistics status update webhook.
 * ECPay posts URL-encoded form data with AllPayLogisticsID + RtnCode.
 */
export async function processLogisticsWebhook(
  params: Record<string, string>
): Promise<void> {
  const { hashKey, hashIV } = requireEcpayConfig();

  if (!verifyEcpayMac(params, hashKey, hashIV)) {
    throw new LogisticsError("Webhook 簽章驗證失敗。");
  }

  const ecpayLogisticsId = params.AllPayLogisticsID;
  const rtnCode = params.RtnCode;
  const logisticsSubType = params.LogisticsSubType ?? "";
  const updateDate = params.UpdateStatusDate;

  if (!ecpayLogisticsId) throw new LogisticsError("缺少 AllPayLogisticsID。");

  const shipment = await prisma.shipment.findFirst({
    where: { ecpayLogisticsId }
  });
  if (!shipment) return; // unknown, ignore silently

  const isHome = logisticsSubType === "TCAT" || logisticsSubType === "ECAN";
  const statusMap = isHome ? ECPAY_HOME_STATUS_MAP : ECPAY_CVS_STATUS_MAP;
  const newStatus = statusMap[rtnCode];
  if (!newStatus) return; // unrecognised code

  const data: Record<string, unknown> = { status: newStatus };

  if (newStatus === ShipmentStatus.IN_TRANSIT && !shipment.shippedAt) {
    data.shippedAt = updateDate ? new Date(updateDate) : new Date();
  }
  if (newStatus === ShipmentStatus.AT_STORE && !shipment.arrivedAt) {
    data.arrivedAt = updateDate ? new Date(updateDate) : new Date();
  }
  if (newStatus === ShipmentStatus.DELIVERED && !shipment.deliveredAt) {
    data.deliveredAt = updateDate ? new Date(updateDate) : new Date();
  }

  await prisma.shipment.update({ where: { id: shipment.id }, data });

  // Cascade to order status
  if (newStatus === ShipmentStatus.DELIVERED) {
    await prisma.order.update({
      where: { id: shipment.orderId },
      data: { status: "DELIVERED", deliveredAt: data.deliveredAt as Date }
    });
  } else if (
    newStatus === ShipmentStatus.IN_TRANSIT ||
    newStatus === ShipmentStatus.AT_STORE
  ) {
    await prisma.order.update({
      where: { id: shipment.orderId },
      data: { status: "SHIPPED", shippedAt: data.shippedAt as Date | undefined }
    });
  }
}
